// V17: cross sections measured along a football player's rib cage, not a
// uniformly scaled cylinder. All heights below are in the existing rig's metres.
// Front is the padded sternum/pec shelf; rear is the scapular shelf. The lower
// rib cage retains volume in a forward lean. The waist still mates to the pants.
import {sub,add,mul,cross,norm,dot} from './rig.js';
export const WAIST = Object.freeze({width:.158,front:.120,back:.125});
export function waistScaleFor(build){return build==="power"?1.18:build==="lean"?1.035:1.075;}
const TABLE=[
 // height, half width, anterior depth, posterior depth, superellipse exponent
 [.079,WAIST.width,WAIST.front,WAIST.back,2.00],
 [.102,.161,.125,.126,2.00],
 [.126,.166,.135,.130,2.04],
 [.170,.178,.150,.138,2.10],
 [.210,.193,.173,.152,2.15],
 [.265,.210,.191,.159,2.25],
 [.315,.229,.201,.169,2.38],
 [.365,.240,.205,.174,2.42],
 [.405,.244,.192,.163,2.34],
 [.438,.232,.178,.148,2.20],
 [.465,.187,.137,.121,2.05],
 [.488,.123,.096,.096,2.00],
 [.510,.084,.068,.068,2.00]
];
export function torsoProfile(p,z,waist=1){
 z=Math.max(TABLE[0][0],Math.min(TABLE.at(-1)[0],z));
 const i=Math.max(1,TABLE.findIndex(r=>r[0]>=z)),a=TABLE[i-1],b=TABLE[i],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));
 const r=a.map((n,k)=>n+(b[k]-n)*t),taper=1+(waist-1)*Math.max(0,1-(z-.079)/.24);
 // V29: reduce barrel depth through ribs and sternum, preserve the belt
 // and the collar boundary. The lateral pad cap belongs to the arm/shoulder,
 // not to an inflated thorax. Power builds retain more real trunk mass.
 const shape=Math.max(0,Math.min(1,(z-.105)/.17,(.510-z)/.10));
 const deep=p.build==='power'?.13:p.build==='lean'?.24:.20;
 const back=p.build==='power'?.09:p.build==='lean'?.17:.14;
 const narrow=p.build==='power'?.014:p.build==='lean'?.052:.035;
 return {width:r[1]*p.width*taper*(1-narrow*shape),front:r[2]*p.bulk*(1-deep*shape),back:r[3]*p.bulk*(1-back*shape),exponent:r[4]-.18*shape};
}
const signedPow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
export function chestSurface(p,z,x,waist=1){
 const r=torsoProfile(p,z,waist),u=Math.min(.998,Math.abs(x)/r.width);
 return r.front*Math.pow(1-u**r.exponent,1/r.exponent);
}
export function torsoMesh(mesh,p,mat,waist=1){
 const N=48,heights=[...new Set([...TABLE.map(r=>r[0]),.124,.144,.191,.232,.286,.336,.385,.418])].sort((a,b)=>a-b),points=heights.map(z=>{
  const r=torsoProfile(p,z,waist);
  return Array.from({length:N},(_,i)=>{
   const t=i*2*Math.PI/N,cs=Math.cos(t),sn=Math.sin(t),x=r.width*signedPow(cs,2/r.exponent),y=(sn>=0?r.front:r.back)*signedPow(sn,2/r.exponent);
   const load=Math.max(0,Math.min(1,p.up[1]*1.8)),lift=Math.max(0,Math.min(1,(p.arms[x<0?0:1].hand[2]-p.arms[x<0?0:1].shoulder[2]+.12)*3));
   const mask=Math.max(0,Math.min(1,(z-.095)/.045,(.45-z)/.06))*Math.max(0,Math.min(1,(Math.abs(x)/p.width-.07)/.065));
   const fold=.0046*(.18+load+.42*lift)*mask*Math.sin((z+.27*Math.abs(x)/p.width)*85);
   return {p:p.loc(x/p.width,y+sn*fold,z),uv:[x,z,sn]};
  });
 });
 const vertices=points.map((row,j)=>row.map((v,i)=>{
  const a=row[(i+N-1)%N].p,b=row[(i+1)%N].p,c=points[Math.max(0,j-1)][i].p,d=points[Math.min(points.length-1,j+1)][i].p;
  const n=norm(cross(sub(b,a),sub(d,c)));return {...v,n};
 }));
 for(let j=1;j<vertices.length;j++)for(let i=0;i<N;i++){const k=(i+1)%N;mesh.quad(vertices[j-1][i],vertices[j-1][k],vertices[j][k],vertices[j][i],mat)}
 // Closing only the waistband/neck openings. Numbers remain anchored to cloth UV.
 for(const j of [0,vertices.length-1]){const z=heights[j],row=vertices[j],center={p:p.loc(0,0,z),n:mul(p.spineSection?p.spineSection(z).U:p.up,j===0?-1:1),uv:[0,z,0]};for(let i=0;i<N;i++)mesh.tri(center,row[i],row[(i+1)%N],mat)}
 return {rings:heights.length,segments:N,waistRing:points[0].map(v=>v.p),contactVertices:vertices.flat() };
}
