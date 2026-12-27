// Bound directional differences caused by combining three small rotations.
// Quaternion angle bounds the error for every possible Moon direction.
const { Quaternion, Vector3 } = require('three');
const C1=[0.05172545,0.01113669,0.00353134],S1=[-0.01015903,0.04819089,0.02160694];
const C2=[-0.001018409,-0.033707825,-0.016690422],S2=[0.032371817,0.000300624,0.002133262];
const C3=[0.09435066,1.31429537,0.47646831],S3=[-1.42484445,0.09831148,0.09853085];
function vector(C,S,node,scale=1) { return C.map((c,i)=>scale*(c*Math.cos(node)+S[i]*Math.sin(node))); }
function quat(v) {const axis=new Vector3(...v);const a=axis.length()*Math.PI/180;return a===0?new Quaternion():new Quaternion().setFromAxisAngle(axis.normalize(),a);}
function error(node,pvp) {
  const v1=vector(C1,S1,node),v2=vector(C2,S2,node),v3=vector(C3,S3,node,Math.sin(pvp));
  const exact=quat(v3).multiply(quat(v2)).multiply(quat(v1));
  const approx=quat(v1.map((x,i)=>x+v2[i]+v3[i]));
  const delta=approx.clone().invert().multiply(exact).normalize();
  return 2*Math.atan2(Math.hypot(delta.x,delta.y,delta.z),Math.abs(delta.w))*180/Math.PI*3600;
}
function summarize(label,values) { values.sort((a,b)=>a-b);let sum=0;for(const v of values)sum+=v*v;console.log(label, 'n',values.length,'rms arcsec',Math.sqrt(sum/values.length),'p95',values[Math.floor(values.length*.95)],'max',values[values.length-1]); }
const epochs=[];
for(let day=Math.floor((1600-2000)*365.2425);day<=Math.ceil((2200-2000)*365.2425);day++) {const years=day/365.2425;epochs.push(error(-0.33780566*years-(-296)*Math.PI/180,-0.0002479160869310127*years));}
summarize('1600–2200 daily rotation-angle bound',epochs);
const cycle=[];for(let p=0;p<360;p++)for(let n=0;n<360;n++)cycle.push(error(n*Math.PI/180,p*Math.PI/180));
summarize('full independent phase grid rotation-angle bound',cycle);
console.log('combined constant cos:',C1.map((x,i)=>x+C2[i]));
console.log('combined constant sin:',S1.map((x,i)=>x+S2[i]));
