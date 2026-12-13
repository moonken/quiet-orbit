// Local-only, versioned flight records. Playback interpolates the original inertial trajectory.
const Telemetry=(()=>{
 const key='quiet-orbit.flight-record-v1',validKinds=['perfect','hit','miss'];
 function capture(f){
   return {v:1,time:Math.round(f.age*1000)/1000,hits:f.hits,perfect:f.perfect,trace:f.trace,
    laps:f.gates.filter(g=>g.res).map(g=>[g.at,g.res,g.err])};
 }
 function valid(r){
   if(r?.v!==1||!Array.isArray(r.trace)||r.trace.length<2||r.trace.length>400||
    !Array.isArray(r.laps)||r.laps.length!==4||!Number.isInteger(r.hits)||!Number.isInteger(r.perfect)||
    !Number.isFinite(r.time)||r.time<4||r.time>40||r.hits<2||r.hits>4||r.perfect<0||r.perfect>r.hits)return false;
   for(let j=0;j<r.trace.length;j++){
    const p=r.trace[j],q=r.trace[j-1];
    if(!Array.isArray(p)||p.length!==4||!p.every(Number.isFinite)||p[0]<0||p[0]>r.time+.002||
     Math.abs(p[1])>7||Math.abs(p[2])>4||p[3]<0||p[3]>364||q&&(p[0]<=q[0]||p[3]<q[3]))return false;
   }
   if(r.trace[0][0]!==0||r.trace.at(-1)[3]!==364||Math.abs(r.trace.at(-1)[0]-r.time)>.002)return false;
   if(!r.laps.every((p,i)=>Array.isArray(p)&&p.length===3&&Number.isFinite(p[0])&&
    p[0]>(i?r.laps[i-1][0]:0)&&p[0]<r.time&&validKinds.includes(p[1])&&Number.isFinite(p[2])&&p[2]>=0))return false;
   return r.laps.filter(p=>p[1]!=='miss').length===r.hits&&r.laps.filter(p=>p[1]==='perfect').length===r.perfect;
 }
 function beats(r,b){return valid(r)&&(!b||r.hits>b.hits||r.hits===b.hits&&(r.perfect>b.perfect||r.perfect===b.perfect&&r.time<b.time-.035))}
 function sample(r,t){
   const points=r.trace, end=points.length-1;
   if(t<=0)return points[0].slice(1);
   if(t>=r.time)return points[end].slice(1);
   let l=0,h=end;
   while(h-l>1){const m=(l+h)>>1;if(t>=points[m][0])l=m;else h=m}
   const a=points[l],b=points[h],k=(t-a[0])/(b[0]-a[0]);
   return [1,2,3].map(i=>a[i]+(b[i]-a[i])*k);
 }
 function read(store){
   try{const raw=store.getItem(key);if(raw&&raw.length<52000){const r=JSON.parse(raw);if(valid(r))return r}}catch{}
   return null;
 }
 function persist(store,r){
   if(!valid(r))return false;
   try{store.setItem(key,JSON.stringify(r));return true}catch{return false}
 }
 return {key,capture,valid,beats,sample,read,persist};
})();
if(typeof module!=='undefined')module.exports=Telemetry;
