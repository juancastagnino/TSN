// Compare two adjacent longitude-like rotations with their common-axis fit.
const { Quaternion, Vector3 } = require('three');
const D2R=Math.PI/180, A=new Vector3(0,-Math.sin(23.4393*D2R),Math.cos(23.4393*D2R));
const C1=[-0.00005966,0.00005681,-0.00007066], S1=[0.00002594,0.01312985,-0.03000592];
const C2=[0.00002427,-0.00003926,-0.00004428], S2=[0.00003790,-0.01327348,0.03054385];
const dot=v=>new Vector3(...v).dot(A);
const p=[dot(C1),dot(S1),dot(C2),dot(S2)];
function vec(c,s,phase){return c.map((v,i)=>v*Math.cos(phase)+s[i]*Math.sin(phase));}
function quat(v){let axis=new Vector3(...v),angle=axis.length()*D2R;return angle===0?new Quaternion():new Quaternion().setFromAxisAngle(axis.normalize(),angle);}
const vals=[];
for(let i=0;i<360;i++)for(let j=0;j<360;j++){
 const a=i*D2R,b=j*D2R;
 const exact=quat(vec(C2,S2,b)).multiply(quat(vec(C1,S1,a)));
 const angle=(p[0]*Math.cos(a)+p[1]*Math.sin(a)+p[2]*Math.cos(b)+p[3]*Math.sin(b))*D2R;
 const approx=new Quaternion().setFromAxisAngle(A,angle);
 const delta=approx.clone().invert().multiply(exact).normalize();
 vals.push(2*Math.atan2(Math.hypot(delta.x,delta.y,delta.z),Math.abs(delta.w))*180/Math.PI*3600);
}
vals.sort((a,b)=>a-b);console.log('axis',A.toArray(),'scalar coefficients deg',p);
console.log('phase grid n',vals.length,'relative rotation RMS/max arcsec',Math.sqrt(vals.reduce((a,v)=>a+v*v,0)/vals.length),vals[vals.length-1]);
