import {jointLoads,armLoads} from './bodyRig.js';
import {material} from './raster.js';
import {WAIST} from './torso.js';
import {pantsFabric} from './textile.js';
import {varsityBitmap} from './varsity.js';
import {footBasis} from './footRig.js';
// Anatomically joined garment surfaces, no intersecting hip balls, cylinder
// end caps, or separate knee spheres. Boundary topology is joined at the crotch
// seam and normals are accumulated across neighbouring panels.
import {add,sub,mul,dot,len,norm,cross,lerp,deg} from './rig.js';
const mix=(a,b,t)=>a+(b-a)*t;
const unitX=[1,0,0],unitY=[0,1,0],unitZ=[0,0,1];
const point=(c,x,y,X,Y)=>add(c,add(mul(X,x),mul(Y,y)));
function frameAcross(tangent,xref,front){
 const D=norm(tangent);
 let X=norm(sub(xref,mul(D,dot(xref,D))));
 if(len(X)<.01)X=norm(cross(front,D));
 let Y=norm(cross(X,D));
 if(dot(Y,front)<0)Y=mul(Y,-1);
 return {X,Y,D};
}
// A ring mesh, stored as indexed faces in a normal-averaging builder.
export class Surface {
 constructor(){this.vertices=[];this.faces=[];this.ids=new Map();this.same=new Map()}
 vertex(p){
  /* (the same point object again is the same vertex: skip building its key) */
  const known=this.same.get(p);if(known!==undefined)return known;
  const k=Math.round(p[0]*1e6)+','+Math.round(p[1]*1e6)+','+Math.round(p[2]*1e6);
  let i=this.ids.get(k);
  if(i===undefined){i=this.vertices.length;this.vertices.push({p,n:[0,0,0]});this.ids.set(k,i)}
  this.same.set(p,i);return i;
 }
 tri(a,b,c,m){
  const A=this.vertex(a),B=this.vertex(b),C=this.vertex(c);
  if(A===B||B===C||C===A)return;
  const v=this.vertices,n=cross(sub(b,a),sub(c,a));if(len(n)<1e-12)return;
  // Weight by triangle area to retain stable silhouette near seams.
  for(const q of [v[A].n,v[B].n,v[C].n]){q[0]+=n[0];q[1]+=n[1];q[2]+=n[2]}
  this.faces.push([A,B,C,m]);
 }
 quad(a,b,c,d,m){this.tri(a,b,c,m);this.tri(a,c,d,m)}
 strip(A,B,s,mat,i0=0,i1=A.length-1){
  for(let i=i0;i<i1;i++){
   const m=typeof mat==='function'?mat(i):mat;
   if(s>0)this.quad(A[i],B[i],B[i+1],A[i+1],m);
   else this.quad(A[i],A[i+1],B[i+1],B[i],m);
  }
 }
 emit(mesh){
  const v=this.vertices.map(x=>({p:x.p,n:norm(x.n),...(x.uv?{uv:x.uv}:{})}));
  for(const [a,b,c,m] of this.faces)mesh.tri(v[a],v[b],v[c],m);
  return {vertices:v.length,faces:this.faces.length};
 }
 boundary(){const edges=new Map();for(const [a,b,c] of this.faces)for(const [i,j] of [[a,b],[b,c],[c,a]]){let key=Math.min(i,j)+','+Math.max(i,j);edges.set(key,(edges.get(key)||0)+1)}return [...edges.values()].reduce((o,n)=>(o[n]=(o[n]||0)+1,o),{})}
}
const N=32;
const theta=q=>-Math.PI/2+q/N*Math.PI*2;
function ring(c,tangent,xref,front,rx,ry,s=1,shift=0,rear=0,frontBulge=0,segments=N){
 const {X,Y}=frameAcross(tangent,xref,front);
 return Array.from({length:segments+1},(_,q)=>{let t=-Math.PI/2+q/segments*Math.PI*2,sn=Math.sin(t),cs=Math.cos(t);return point(c,s*cs*rx,(sn*(sn>0?ry+frontBulge:ry*.96+rear)+shift),X,Y)});
}
const zipRing=(A,B,t)=>A.map((p,i)=>lerp(p,B[i],t));
// The pants form one continuous bifurcated garment surface. The pelvis's top
// ellipse attaches to the waist. Two medial arcs share exactly the same points
// along the perineal seam. The leg loops follow hip, knee and ankle transforms.
export function lowerBody(mesh,p,{pants,stripe,socksFor,waistScale=1,pantsStyle=null,kneeProfile={id:"standard",depth:.019}}){
 const {hip,HX,HF,HU,loc,width:W,bulk:K,up,X,F,legs}=p;
 pants=pantsFabric(pants);
 // Exactly the same 48 sampled vertices and local frame as the jersey's
 // bottom ring. There is no independently tilted waistband.
 const N=48,theta=q=>-Math.PI/2+q/N*Math.PI*2;
 const lowerRing=(c,tangent,xref,front,rx,ry,s=1,shift=0,rear=0,frontBulge=0)=>ring(c,tangent,xref,front,rx,ry,s,shift,rear,frontBulge,N);
 const surf=new Surface(),waistWidth=WAIST.width*W*waistScale,waistFront=WAIST.front*K,waistBack=WAIST.back*K,
       hipWidth=.185*W*(p.build==='power'?1.045:1),frontDepth=.120*K,backDepth=.145*K;
 const hipAt=(x,y,z)=>add(hip,add(add(mul(HX,x),mul(HF,y)),mul(HU,z)));
 const waistRing=(s,z,w,front,back)=>Array.from({length:N+1},(_,q)=>{
   const t=theta(q),sn=Math.sin(t);
   return loc(s*Math.cos(t)*w/W,sn*(sn>0?front:back),z);
 });
 // Anatomical iliac crest, posterior glute slope and a common perineum.
 // The two inner arcs remain exactly coincident; the hip joint doesn't
 // protrude from the fabric when the thigh flexes.
 const jun=(q,s)=>{
  const t=theta(q),sn=Math.sin(t),cs=Math.cos(t);
  const forward=sn*(sn>0?frontDepth:backDepth);
  if(q<=N/2)return hipAt(s*cs*hipWidth,forward,-.033+.029*cs-.012*Math.max(0,-sn)**2);
  return hipAt(0,forward-.011*(-cs),-.033-.120*(-cs)-.012*Math.max(0,-sn)**2);
 };
 let hipMeta=[];
 let legMeta=[];
 for(let i=0;i<2;i++){
  const l=legs[i],s=i===0?-1:1,D=norm(sub(l.knee,l.hip)),S=norm(sub(l.ankle,l.knee)),M=norm(add(D,S)),blendT=len(M)<.1?D:M;
  const load=jointLoads(p,l);
  const tops=waistRing(s,.079,waistWidth,waistFront,waistBack);
  // Sacral surface expands continuously into the gluteal muscles. Front
  // waist-to-hip curve retains abdominal volume rather than folding in.
  const iliac=waistRing(s,.055,mix(waistWidth,hipWidth,.30),.120*K,.124*K),
        glute=waistRing(s,.016,mix(waistWidth,hipWidth,.79),.121*K,.132*K);
  const saddle=Array.from({length:N+1},(_,q)=>{
   const pt=jun(q,s);if(q>N/2)return pt; // invariant medial seam
   const t=theta(q),w=Math.max(0,Math.cos(t)),rear=Math.max(0,-Math.sin(t));
   // Glute follows upper femur slightly; no side-to-side gap in the crotch.
   const shift=mul(sub(lerp(l.hip,l.knee,.10),l.hip),w*.20);
   const extension=Math.max(0,-dot(D,HF)),flexion=Math.max(0,dot(D,HF));
   return add(add(pt,shift),mul(HF,-(.009+.005*load.glute)*K*rear*w*extension-.006*K*Math.max(0,Math.sin(t))*w*flexion));
  });
  // Only the OUTER semi-ring connects to the waistband. Both inner arcs
  // converge into a shared, closed crotch seam and do not double up at the waist.
  // Match the stripe path on every ring; the geometry moves, the pattern
  // remains on the outer seam through hip flexion and knee rotation.
  const blue=material('#163d87','stripe'),silver=material('#8b99a7','stripe');
  const st=q=>{
   if(pantsStyle==='nyg-home')return q===10||q===14?blue:q===11||q===13?silver:q===12?stripe:pants;
   if(pantsStyle==='nyg-away')return q===9||q===15||q>=11&&q<=13?stripe:pants;
   return q>=11&&q<=13?stripe:pants;
  };
  surf.strip(tops,iliac,s,st,0,N/2);surf.strip(iliac,glute,s,st,0,N/2);surf.strip(glute,saddle,s,st,0,N/2);
  const uvRing=(r,t)=>r.forEach((v,q)=>{const k=v.map(x=>Math.round(x*1e6)).join(',');const id=surf.ids.get(k);if(id!==undefined)surf.vertices[id].uv=[Math.cos(theta(q)),Math.sin(theta(q)),t]});
  uvRing(tops,-.28);uvRing(iliac,-.23);uvRing(glute,-.12);
  hipMeta.push({top:tops.slice(0,N/2+1),iliac:iliac.slice(0,N/2+1),glute:glute.slice(0,N/2+1),saddle:saddle.slice(0,N/2+1)});
  // A gradual fleshy upper thigh, with anterior quadriceps/hamstring depth.
  // The first complete ring sits below the saddle; interpolation avoids a
  // dislocated ball-and-socket appearance even during long sprint strides.
  const makeThigh=(t,rx,ry,shift=0)=>{const contract=(.007+.007*load.hamstring)*Math.sin(Math.PI*t)*K,quad=(.007+.005*load.quad)*Math.sin(Math.PI*t)*K;return lowerRing(lerp(l.hip,l.knee,t),D,HX,HF,rx*K,ry*K,s,shift*K,contract,quad)};
  const padRing=(base,tangent,amount)=>{const {Y}=frameAcross(tangent,HX,HF);return base.map((v,q)=>{const front=Math.max(0,Math.min(1,(Math.sin(theta(q))-.35)/.58));return add(v,mul(Y,kneeProfile.depth*K*amount*front*front*(3-2*front)))})};
  const t0=padRing(makeThigh(.30,.109,.125,-.004),D,.32),t1=padRing(makeThigh(.43,.107,.119,.001),D,.64),t2=padRing(makeThigh(.60,.093,.103,.004),D,.64),t3=padRing(makeThigh(.77,.078,.083,.005),D,.18),t4=padRing(makeThigh(.91,.061,.063,.004),D,.60),t5=padRing(makeThigh(.96,.055,.057,.004),D,.92);
  // Hip skinning has to follow the moving thigh while remaining in the
  // common pelvis. Two blended intermediate loops soften the groin crease.
  const join1=zipRing(saddle,t0,.32),join2=zipRing(saddle,t0,.68);
  // Knee pads sculpted into the same garment. Orient the patella ring
  // between both bones so bent legs don't overlap two circular end caps.
  const bend=Math.sin(load.knee*.5);
  const k0=padRing(lowerRing(add(l.knee,mul(blendT,.003)),blendT,HX,HF,(.054+.002*bend)*K,(.057+.003*bend)*K,s,.006*K,-.012*K*bend,.004*K*bend),blendT,1);
  const k1=padRing(lowerRing(lerp(l.knee,l.ankle,.105),S,HX,HF,.050*K,.055*K,s,.001*K,-.004*K*bend,.002*K*bend),S,.10);
  // Close the front of the knee with the same continuous garment section.
  const cloth=[saddle,join1,join2,t0,t1,t2,t3,t4,t5,k0,k1];
  for(let j=1;j<cloth.length;j++)surf.strip(cloth[j-1],cloth[j],s,st);
  cloth.forEach((r,j)=>uvRing(r,[0,.10,.20,.30,.43,.60,.77,.91,.96,1,1.105][j]));
  // One continuous leg from hem to cleat opening. Socks, compression
  // sleeves and skin are segment materials on this surface, not painted masks.
  const m=socksFor(l,i);
  const shin=(t,rx,ry,shift=0)=>{
   const calf=Math.exp(-(((t-.32)/.23)**2)),tendon=Math.max(0,(t-.66)/.34);
   return lowerRing(lerp(l.knee,l.ankle,t),S,HX,HF,(rx-.002*tendon)*K,ry*K,s,shift*K,(.010+.004*load.calf)*K*calf,-.004*K*calf);
  };
  const rings=[k1,shin(.17,.055,.065,-.004),shin(.28,.058,.069,-.008),shin(.40,.057,.068,-.007),shin(.55,.050,.060,-.004),shin(.68,.043,.050,-.002),shin(.75,.040,.046,0),shin(.92,.038,.042,0),lowerRing(add(l.ankle,mul(footBasis(l).U,-.013)),norm(lerp(S,mul(footBasis(l).U,-1),.76)),footBasis(l).X,footBasis(l).F,.033*K,.036*K,s,0)];
  const section=[m[0],m[0],m[1],m[1],m[2],m[2],m[3],m[3]];
  for(let j=1;j<rings.length;j++)surf.strip(rings[j-1],rings[j],s,section[j-1]);
  // End cap hidden completely by shoe/ankle. Top opens under jersey.
  const c=add(l.ankle,mul(footBasis(l).U,-.013)),last=rings.at(-1);
  for(let q=0;q<N;q++)s>0?surf.tri(last[q],c,last[q+1],section.at(-1)):surf.tri(last[q],last[q+1],c,section.at(-1));
  legMeta.push({side:s,saddle:saddle.length,load,kneePadProfile:kneeProfile.id,padDepth:kneeProfile.depth*K});
 }
 return {...surf.emit(mesh),get boundary(){return surf.boundary()},legMeta,hipMeta,waistSegments:N};
}

// One connected surface for pads, sleeve, biceps, elbow, forearm and wrist.
// This also makes mixed sleeve settings safe, because material assignment is
// performed on the surface itself and cannot reveal an underlying skin tube.
export function armSurface(mesh,p,r,{jersey,stripe,upper,fore,wristMat,bicepMat=null,elbowMat=null,sleeveStyle=null,shoulderNumber=null,numberInk=null,capProfile={id:"hybrid",width:.96,depth:.90,rise:.93,follow:.31}}){
 const {X,F,up,bulk:K}=p;
 const U=norm(sub(r.elbow,r.shoulder)),A=norm(sub(r.hand,r.elbow)),B=norm(add(U,A)),s=r.side==='right'?-1:1,mid=len(B)<.1?U:B;
 const surf=new Surface(),load=armLoads(r);
 // Stable cross-section frame with X projected into the arm plane; use
 // forward rather than pose-dependent ring indices to preserve sleeve bands.
 const rest=norm(add(mul(X,s*.29),add(mul(up,-.94),mul(F,.11)))),padAxis=norm(lerp(rest,U,capProfile.follow));
 const top=(d,rx,ry)=>{
  // Pad follows shoulder elevation partway, while the jersey cuff opens
  // with the humerus. The deltoid does not rotate the entire pad into the ear.
  let t=Math.max(0,Math.min(1,(d+.030)/.158));t=t*t*(3-2*t);
  const axis=norm(lerp(padAxis,U,t));
  // Profile modifies the outer cap only; the inner root remains embedded
  // in the jersey and the sleeve cuff retains its exact stripe path.
  const weight=d<-.064?Math.max(0,(d+.084)/.020):d<.045?1:Math.max(0,(.117-d)/.072);
  const dd=d<0?d*(1+(capProfile.rise-1)*weight):d;
  const center=add(r.shoulder,mul(axis,dd));
  rx*=1+(capProfile.width-1)*weight;ry*=1+(capProfile.depth-1)*weight;
  const muscle=d>.128?Math.sin(Math.PI*Math.min(1,(d-.128)/.187)):0, muscleLoad=p.ball?1:.58;
  return ring(center,axis,X,F,rx*K,ry*K,s,0,.006*load.triceps*muscle*K*muscleLoad,.008*load.biceps*muscle*K*muscleLoad);
 };
 const foreR=(t,rx,ry)=>ring(lerp(r.elbow,r.hand,t),A,X,F,rx*K,ry*K,s,0,.004*Math.sin(Math.PI*Math.min(1,t))*K);
 const joint=ring(r.elbow,mid,X,F,.044*K,.048*K,s,0,.006*Math.sin(load.flex*.5)*K,-.008*Math.sin(load.flex*.5)*K);
 // The pad cap is a shaped fabric-covered shell, not an inflated biceps
 // sphere. The upper sleeve tapers into a straight elastic hem.
 const pad={...jersey,kind:'pad'},hem={...jersey,c:jersey.c.map(v=>Math.round(v*.82)),kind:'jersey-seam'};
 const band=sleeveStyle==='plain'?jersey:stripe;
 const yoke={...jersey,c:jersey.c.map(v=>Math.round(v*.94)),kind:'jersey-seam'};
 const shoulderGlyph=shoulderNumber!==null?varsityBitmap(shoulderNumber):null;
 const shoulderInk=numberInk?{...numberInk,kind:'number',tag:'shoulder-number'}:null;
 const padPrint={...pad,tex:(sn,d,cs,scale)=>{
   if(!shoulderGlyph||!shoulderInk||scale<67||cs<.70||d<-.057||d>.025)return pad;
   const u=.5+(-s*sn)/1.3,v=(d+.057)/.082;
   const i=Math.floor(u*shoulderGlyph.width),j=Math.floor(v*shoulderGlyph.height);
   if(i>=0&&j>=0&&i<shoulderGlyph.width&&j<shoulderGlyph.height&&shoulderGlyph.mask[j*shoulderGlyph.width+i])return shoulderInk;
   return pad;
 }};
 const sections=[
  [top(-.070,.061,.063),padPrint],
  [top(-.063,.087,.083),padPrint],
  [top(-.042,.100,.092),padPrint],
  [top(.004,.103,.096),padPrint],
  [top(.025,.101,.093),padPrint],
  [top(.036,.098,.089),yoke],
  [top(.039,.097,.088),jersey],
  [top(.041,.096,.087),jersey],
  [top(.046,.093,.085),sleeveStyle==='northwestern'?stripe:jersey],
  [top(.053,.091,.083),jersey],
  [top(.060,.089,.081),band],
  [top(.081,.085,.078),jersey],
  [top(.088,.081,.075),band],
  [top(.096,.078,.072),jersey],
  [top(.109,.073,.069),hem],
  [top(.117,.069,.069),jersey],
  [top(.128,.063,.068),upper],
  [top(.155,p.ball?.067:.065,p.ball?.072:.070),upper],
  [top(.195,p.ball?.064:.063,p.ball?.069:.068),bicepMat||upper],
  [top(.235,.060,.064),upper],
  [top(.275,.051,.054),upper],
  [top(.298,.047,.053),upper],
  [joint,elbowMat||fore],
  [foreR(.12,p.ball?.052:.050,p.ball?.055:.053),elbowMat||fore],
  [foreR(.22,.050,.054),fore],
  [foreR(.35,p.ball?.051:.050,p.ball?.054:.053),fore],
  [foreR(.48,.047,.051),fore],
  [foreR(.63,.041,.046),fore],
  [foreR(.78,.035,.039),fore],
  [foreR(.87,.034,.036),wristMat],
  [foreR(1.035,.031,.033),wristMat]
 ];
 // At near-horizontal upper arms averaging the tangent can invert the
 // projected cross-section; orient quad normals with a ring/radial test.
 for(let j=1;j<sections.length;j++){
  const a=sections[j-1][0],b=sections[j][0],m=sections[j-1][1];
  // Detect actual orientation between the two rings. Stable in all poses.
  const cc=a.slice(0,N).reduce((v,x)=>add(v,mul(x,1/N)),[0,0,0]);
  const rad=sub(a[8],cc),n=cross(sub(b[8],a[8]),sub(b[9],a[8])),sign=dot(n,rad)>0?1:-1;
  surf.strip(a,b,sign,m);
 }
 const padD=[-.084,-.064,-.038,.004,.025,.036];
 for(let j=0;j<padD.length;j++)sections[j][0].forEach((v,i)=>{
  const id=surf.ids.get(v.map(x=>Math.round(x*1e6)).join(','));
  if(id!==undefined)surf.vertices[id].uv=[Math.sin(theta(i)),padD[j],Math.cos(theta(i))];
 });
 // Shoulder is embedded in torso; wrist terminates inside hand, no visible
 // open surface. Close end loops to avoid accidental pinholes.
 for(const [r0,m,first] of [[sections[0][0],jersey,true],[sections.at(-1)[0],wristMat,false]]){
  const center=r0.slice(0,N).reduce((v,x)=>add(v,mul(x,1/N)),[0,0,0]);
  const desired=first?mul(U,-1):A;
  for(let q=0;q<N;q++){
   const norm0=cross(sub(r0[q],center),sub(r0[q+1],center));
   if(dot(norm0,desired)>0)surf.tri(center,r0[q],r0[q+1],m);else surf.tri(center,r0[q+1],r0[q],m);
  }
 }
 return {...surf.emit(mesh),get boundary(){return surf.boundary()},load,padProfile:capProfile.id,contactRings:{biceps:sections.slice(16,22).flatMap(s=>s[0]),forearm:sections.slice(23,30).flatMap(s=>s[0])}};
}
