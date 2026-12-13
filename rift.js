// Additive procedural light, composited into the real 3D scene. No video or textures.
function BuildRift(T,scene){
 const root=new T.Group();scene.add(root);
 const riftMat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},power:{value:0}},transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`
   varying vec2 q;
   void main(){q=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec2 q;uniform float clock;uniform float power;
   void main(){
    float r=length(q),a=atan(q.y,q.x);
    float arms=pow(.5+.5*sin(a*5.-21.*r+2.4*clock+sin(a*3.+clock)*.52),9.);
    float ripple=pow(.5+.5*sin(68.*r-11.*clock+2.*sin(a*4.+clock)),8.);
    float s=(r-.53-.045*sin(a*5.+clock))*6., b=(r-.35+.03*sin(a*7.))*3.9;
    float shell=exp(-s*s), blade=exp(-b*b);
    float blue=(.16+arms*.82+ripple*.19)*shell;
    float core=exp(-29.*r);
    vec3 cool=mix(vec3(.13,.27,.99),vec3(.27,.87,1.),.5+.5*sin(a*3.-clock));
    vec3 hot=vec3(.99,.41,.19);
    vec3 light=cool*blue+hot*(.24*blade*pow(.5+.5*cos(a*4.+25.*r-clock*2.),12.))+vec3(.56,.81,.94)*core;
    gl_FragColor=vec4(light,power*(1.-smoothstep(.72,1.,r)));
   }
  `
 });
 const disc=new T.Mesh(new T.PlaneGeometry(25,25),riftMat);disc.position.set(0,0,-358);root.add(disc);
 const ribs=[];
 for(let i=0;i<5;i++){
  const mat=new T.MeshBasicMaterial({color:i%2?0x8879ff:0x73ceff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const mesh=new T.Mesh(new T.TorusGeometry(3.9+i*1.02,.027,8,90),mat);
  root.add(mesh);mesh.position.set(0,0,-346-i*3.15);
  ribs.push(mesh);
 }
 // A luminous braided approach, visible in perspective even before the exit disc.
 const n=112;
 const knots=Array.from({length:5},(_,j)=>{
  const data=new Float32Array(n*3),pos=new T.BufferAttribute(data,3);
  pos.setUsage(T.DynamicDrawUsage);
  const m=new T.Line(new T.BufferGeometry().setAttribute('position',pos),new T.LineBasicMaterial({
   color:j%2?0x9280ff:0x79d4ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  m.frustumCulled=false;root.add(m);return {m,data,pos};
 });
 function draw(f,reduced){
  root.visible=!!f.storm&&f.next>=4&&f.hits>=2&&f.d<364;
  if(!root.visible)return;
  const t=reduced?0:f.age;
  const energy=Math.max(.18,Math.min(1,(f.d-326)/23));
  riftMat.uniforms.clock.value=t;riftMat.uniforms.power.value=energy*(reduced?.63:1);
  ribs.forEach((m,i)=>{
   m.rotation.set(.08*Math.sin(t+i),.06*Math.cos(.6*t+i),t*.12);
   m.material.opacity=energy*(.38+.12*Math.sin(t*2-i*.62));
  });
  knots.forEach(({m,data,pos},j)=>{
   m.visible=!reduced;
   if(reduced)return;
   for(let k=0;k<n;k++){
    const u=k/(n-1),a=u*9.4+j*6.283185/5+t*.76,r=(1-u)*5.5+3.4+.24*Math.sin(t*2+u*18);
    data.set([Math.cos(a)*r,Math.sin(a)*r,-324-u*34],k*3);
   }
   pos.needsUpdate=true;m.material.opacity=energy*.59;
  });
 }
 return {draw};
}
