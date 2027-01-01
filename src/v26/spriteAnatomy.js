import {FOOT_PROFILE as FOOT,footBasis,footPoint} from './footRig.js';
// Hybrid art: original authored 2D equipment profiles, bevel-extruded onto the
// live 3D rig. Texture marks are explicit sprite-art shapes, not smooth shading.
// The 2D profiles are generated at actual world size in the hand/foot plane.
// Both sides and edges are real depth-tested triangles.
import {add,sub,mul,dot,len,norm,cross,lerp,deg} from './rig.js';
import {pushOutside,ballDistance} from './ballGrip.js';
import {material,loft,ellipsoid} from './raster.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lighter=(m,amount,kind=m.kind)=>({c:m.c.map((v,i)=>clamp(Math.round(v+amount+(i===2?2:0)),0,255)),kind});
const darker=(m,amount,kind=m.kind)=>lighter(m,-amount,kind);
const polyArea=p=>p.reduce((v,a,i)=>{let b=p[(i+1)%p.length];return v+a[0]*b[1]-a[1]*b[0]},0);
const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function insideTriangle(p,a,b,c){return cross2(a,b,p)>=-1e-8&&cross2(b,c,p)>=-1e-8&&cross2(c,a,p)>=-1e-8}
function ears(poly){
 let p=poly.map((_,i)=>i);if(polyArea(poly)<0)p.reverse();let out=[];
 while(p.length>3){
  let ear=-1;
  for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];if(cross2(poly[a],poly[b],poly[c])<=1e-9)continue;
   if(p.some(d=>d!==a&&d!==b&&d!==c&&insideTriangle(poly[d],poly[a],poly[b],poly[c])))continue;out.push([a,b,c]);ear=i;break}
  if(ear<0)throw Error('Invalid art silhouette');p.splice(ear,1);
 }
 out.push(p);return out
}
// Printable original silhouette. Longitudinal Y goes from overlapping cuff
// to fingertip; thumb is on +X. Four independent graduated finger tips.
const OPEN=[
 [-.030,-.020],[.026,-.020],[.033,.019],[.045,.027],[.067,.055],[.068,.068],[.057,.076],[.046,.070],[.029,.051],
 [.033,.088],[.045,.133],[.043,.145],[.032,.148],[.025,.140],[.016,.100],
 [.016,.154],[.010,.167],[-.003,.167],[-.008,.156],[-.007,.104],
 [-.016,.148],[-.024,.155],[-.035,.151],[-.038,.139],[-.027,.096],
 [-.038,.124],[-.047,.127],[-.057,.123],[-.059,.111],[-.047,.077],[-.046,.050],[-.037,.021]
];
const GRIP=[
 [-.033,-.021],[.032,-.021],[.043,.012],[.057,.032],[.057,.059],[.047,.072],[.037,.072],
 [.039,.093],[.030,.108],[.005,.117],[-.022,.113],[-.040,.099],[-.049,.072],[-.049,.043],[-.039,.014]
];
const RELAX=[
 [-.028,-.022],[.028,-.022],[.034,.016],[.042,.034],[.052,.049],[.046,.061],[.035,.059],[.024,.045],
 [.028,.085],[.030,.112],[.021,.126],[.011,.123],[.007,.094],[.006,.132],[-.006,.141],[-.018,.135],[-.020,.096],
 [-.026,.129],[-.037,.129],[-.046,.119],[-.040,.089],[-.049,.104],[-.060,.097],[-.062,.082],[-.046,.045],[-.037,.020]
];
// A loose running hand: fingers curled into a soft C, not a rigid fist
// or the splayed receiving glove. Thumb and finger tips remain separate.
const STRIDE_RELAX=[
 [-.028,-.022],[.028,-.022],[.034,.017],[.045,.030],[.052,.047],[.046,.059],
 [.034,.058],[.024,.046],[.025,.080],[.020,.106],[.009,.112],[-.001,.106],
 [-.004,.088],[-.011,.114],[-.023,.118],[-.033,.111],[-.034,.089],
 [-.043,.105],[-.054,.100],[-.057,.088],[-.048,.067],[-.044,.044],[-.037,.020]
];
const artwork={open:OPEN,grip:GRIP,relax:RELAX,strideRelax:STRIDE_RELAX};
const triCache=Object.fromEntries(Object.entries(artwork).map(([k,p])=>[k,ears(p)]));
export const HAND_PROFILES=artwork;
// Local coordinates are in metres. The slight inner/front relief is deliberately
// kept small. A glove looks like a connected hand, never a cluster of spheres.
export function sculptHand(mesh,p,r,{glove,skin,mode='grip',ball=null,cameraYaw=50,cameraElevation=13}={}){
 const bare=glove.kind==='skin',M=glove,edge=darker(M,bare?12:26),crease=darker(M,bare?21:49),highlight=lighter(M,bare?10:9),panel=darker(M,bare?8:31);
 const firstTri=mesh.tris.length,fit=ball?r.gripFit:null;
 const fore=norm(sub(r.hand,r.elbow)),side=r.side==='right'?-1:1,project=(v,axis)=>sub(v,mul(axis,dot(v,axis)));
 const catchHigh=p.name==='catch_high'||/^secure_high/.test(p.motionName||''),catchChest=p.name==='catch_chest'||/^secure_chest/.test(p.motionName||'');
 const throwing=r.handIntent==='throw'||p.name==='throw_release',blocking=p.name==='block_engaged'||/^engage_/.test(p.motionName||'');
 const flatF=norm([p.F[0],p.F[1],0]),flatX=norm([p.X[0],p.X[1],0]);
 let finger=fore,palmNormal;
 // The rotation is anatomical, determined by what the hand is doing, never
 // by the camera. A supinating radius/ulna rotates the palm about the wrist.
 if(ball&&mode==='grip'){
  const toward=norm(sub(ball.center,r.hand));finger=norm(add(mul(fore,.78),mul(toward,.24)));palmNormal=toward;
 }else if(mode==='open'){
  if(throwing){finger=norm(add(mul(fore,.83),mul(p.up,-.37)));palmNormal=norm(add(mul(p.up,-.8),mul(p.F,.35)))}
  else if(catchHigh){finger=norm(add(mul(fore,.64),mul([0,0,1],.52)));palmNormal=norm(add(mul(flatF,.89),mul(flatX,side*.22)))}
  else if(catchChest){finger=norm(add(mul(fore,.63),mul(p.up,.58)));palmNormal=norm(add(mul(p.F,.85),mul(p.X,-side*.38)))}
  else if(blocking){finger=norm(add(mul(fore,.17),mul([0,0,1],.96)));palmNormal=norm(add(mul(flatF,.91),mul(flatX,side*.40)))}
  else{finger=norm(add(mul(fore,.84),mul(p.up,.24)));palmNormal=norm(add(mul(p.F,.74),mul(p.X,-side*.55)))}
 }else{
  let bend=project(p.up,fore);if(len(bend)<.01)bend=project(p.F,fore);
  const flex=deg(r.wristFlex??(mode==='strideRelax'?-4:0));
  finger=norm(add(mul(fore,Math.cos(flex)),mul(norm(bend),Math.sin(flex))));
  palmNormal=norm(add(mul(p.F,.23),mul(p.X,-side*.95)));
 }
 if(r.contactNormal){palmNormal=r.contactNormal;finger=norm(add(mul(fore,.42),mul(r.contactFinger,.58)))}
 if(dot(finger,fore)<(blocking?.10:.49))finger=norm(add(mul(fore,blocking?.35:.68),mul(finger,.50)));
 let normal=norm(project(palmNormal,finger));if(len(normal)<.01)normal=norm(project(p.X,finger));if(len(normal)<.01)normal=norm(project(p.up,finger));
 // RIGHT thumb and LEFT thumb have opposite handedness in the same palm
 // coordinate system. Cross(finger,palm) points to the thumb on left hands.
 let across=mul(norm(cross(finger,normal)),side);
 if(fit){finger=fit.forward;normal=fit.normal;across=fit.thumb;}
 const S=p.build==='power'?1.08:p.build==='lean'?.98:1.025,origin=add(r.hand,mul(fore,-.009));
 const local=(x,y,z)=>fit?fit.map(x,y,Math.max(.002,.026-z*S)):add(origin,add(add(mul(across,x*S*1.24),mul(finger,y*S*.96)),mul(normal,z*S*1.33)));
 // Anatomical palm with tapered thenar base, wrist overlaps cuff. Four
 // separate metacarpal heads and curved finger chains, not a mitten silhouette.
 const palmRings=[[-.022,.032,.025],[.005,.035,.023],[.030,.041,.025],[.058,bare?.044:.046,.023],[.077,bare?.040:.043,.019]];
 const art={...M,tex:(x,y,z)=>{
  if(!bare&&y>.049&&y<.061&&z<-.006)return highlight; if(y<.011)return panel;
  if(bare){if(z>.012&&y>.051&&y<.055&&Math.abs(x)<.030)return crease;return null;}
  if(z<-.009&&y>.019&&y<.057&&Math.abs(x)<.030)return highlight;
  if(z>.008&&y>.012&&y<.064&&Math.abs(x)<.020)return panel;
  if(z<-.010&&y>.020&&y<.056&&Math.abs(x)>.027)return edge;
  if(y>.064&&y<.072&&z<-.008)return crease;
  return null;
 }};
 let rings=palmRings.map(([y,w,h])=>Array.from({length:16},(_,i)=>{
  const q=2*Math.PI*i/16,x=w*Math.cos(q),z=h*Math.sin(q);
  return {p:local(x,y,z),n:norm(add(mul(across,Math.cos(q)*h),mul(normal,Math.sin(q)*w))),uv:[x,y,z]};
 }));
 for(let i=1;i<rings.length;i++)for(let j=0;j<16;j++)mesh.quad(rings[i-1][j],rings[i][j],rings[i][(j+1)%16],rings[i-1][(j+1)%16],art);
 for(const i of [0,rings.length-1])for(let j=0;j<16;j++)mesh.tri({p:local(0,palmRings[i][0],0),n:mul(finger,i?1:-1)},rings[i][j],rings[i][(j+1)%16],M);
 const digits=[],open=mode==='open',grip=mode==='grip',curl=grip?1:open?.13:mode==='strideRelax'?.66:.43;
 function digit(points,radii,name){
  let rr=radii.map(v=>v*S*(fit?1:1.28));const world=points.map((q,i)=>fit?fit.map(q[0],q[1],rr[i]+.003+(i===1?.003:0)):local(...q));
  for(let k=0;k<world.length-1;k++)loft(mesh,world[k],world[k+1],[[0,rr[k],rr[k]*.84],[1,rr[k+1],rr[k+1]*.82]],k===1?panel:M,{ref:across,sides:8});
  for(let k=1;k<world.length-1;k++)ellipsoid(mesh,world[k],across,finger,normal,rr[k],rr[k]*.86,rr[k]*.80,k===1?M:panel,8,5);
  ellipsoid(mesh,world.at(-1),across,finger,normal,rr.at(-1),rr.at(-1)*.92,rr.at(-1)*.74,M,8,5);
  digits.push({name,joints:world});
 }
 for(let i=0;i<4;i++){
  const x=[.029,.009,-.011,-.031][i],L=[.076,.087,.080,.061][i],spread=open?[.012,.003,-.005,-.014][i]:[.002,0,-.002,-.004][i],r0=[.0101,.0103,.0097,.0088][i];
  const bend=r.point?(i===0?.04:1.7):(fit?.12:curl)*(i===3?1.13:1),q1=.42*L,q2=.33*L,q3=.25*L;
  const f1=.18*bend,f2=.88*bend,f3=1.62*bend;
  const pts=[[x,.068,0],[x+spread*.35,.068+q1*Math.cos(f1),q1*Math.sin(f1)]];
  pts.push([x+spread*.72,pts[1][1]+q2*Math.cos(f2),pts[1][2]+q2*Math.sin(f2)]);
  pts.push([x+spread,pts[2][1]+q3*Math.cos(f3),pts[2][2]+q3*Math.sin(f3)]);
  digit(pts,[r0,r0*.95,r0*.90,r0*.83],['index','middle','ring','little'][i]);
 }
 // Opposable thumb follows curved C shape during gripping and opens toward
 // ball centre when catching. The thumb attaches on the radial side.
 const thumb=fit?[[.031,.019,.003],[.052,.039,.012],[.065,.054,.017],[.058,.072,.023]]:grip?[[.031,.019,.003],[.052,.039,.012],[.043,.062,.035],[.031,.078,.039]]:open?[[.031,.019,.002],[.050,.035,.004],[.068,.052,.009],[.071,.060,.010]]:[[.031,.019,.002],[.048,.037,.007],[.052,.057,.020],[.044,.070,.025]];
 digit(thumb,[.016,.014,.013,.011],'thumb');
 // Project any remaining bevel or capsule vertices out of the exact leather surface.
 if(r.contactSurface){const covered=new Set();for(const tri of mesh.tris.slice(firstTri))for(const v of [tri.a,tri.b,tri.c])covered.add(v);for(const v of covered)v.p=r.contactSurface(v.p)}
 let minClearance=null;if(fit){const unique=new Set();for(const t of mesh.tris.slice(firstTri))for(const v of [t.a,t.b,t.c])unique.add(v);for(const v of unique)v.p=pushOutside(ball,v.p,.0014);minClearance=Math.min(...[...unique].map(v=>ballDistance(ball,v.p)));}
 return {mode,fit:!!fit,minClearance,origin,tip:digits[1].joints.at(-1),width:.089*S*(fit?1:1.24),digits,palmNormal:normal,fingerAxis:finger,thumbAxis:across,foreAxis:fore,handedness:side};
}
// Original art-directed shoe profile: a flat sole, raised heel counter,
// actual upper/ankle cuff and sloping instep. No disconnected ellipsoid sole.
export const FOOT_PROFILE=FOOT;
export function sculptCleat(mesh,l,{shoe,accent,white,sole}){
 const {X,F,U}=footBasis(l);
 const pos=(x,y,z)=>footPoint(l,x,y,z);
 const darkUpper=darker(shoe,29),mid=darker(shoe,14),highlight=lighter(shoe,19),outsole=sole,edge=darker(accent,25);
 const art={...shoe,tex:(x,y,z)=>{
   // High contrast painted heel / side panel, toe cap, and compact lace rows.
   if(z<-.079)return outsole;
   if(z<-.070&&Math.abs(x)>.023)return darkUpper;
   if(z<-.064&&Math.abs(x)>.020)return accent;
   if(y<-.039&&z<-.022&&Math.abs(x)>.024)return accent;
   if(y>.033&&y<.145&&Math.abs(x)>.037&&z<-.042+(y-.085)*.23&&z>-.057+(y-.085)*.20)return accent;
   if(y>.153&&z<-.051)return mid;
   if(y>.145&&z>-.049&&Math.abs(x)>.032)return darkUpper;
   if(Math.abs(x)<.028&&y>.002&&y<.090&&z>-.036){let row=Math.floor((y-.002)/.017);if((y-.002)-row*.017<.006)return white;return darkUpper}
   if(y<-.015&&z>.004)return mid;
   if(y>.122&&z>-.036&&Math.abs(x)<.030)return highlight;
   return null;
 }};
 // Side-wall section runs clockwise, explicitly flat underneath. The intermediate
 // top vertices leave room for the sock inside the shoe opening.
 const rings=FOOT.map(([y,w,b,t])=>{
  const pts=[[-w*.74,b],[-w,b+.010],[-w,b+.031],[-w*.92,t-.018],[-w*.53,t-.004],[0,t],[w*.53,t-.004],[w*.92,t-.018],[w,b+.031],[w,b+.010],[w*.74,b],[0,b]];
  return pts.map(([x,z],k)=>({p:pos(x,y,z),n:norm(add(mul(X,x/(w||1)*.9),mul(U,k===0||k>=10?-1:k===1||k===9?-.25:k===2||k===8?.05:.6))),uv:[x,y,z]}));
 });
 for(let k=0;k<rings.length-1;k++){const a=rings[k],b=rings[k+1];for(let j=0;j<a.length;j++){const g=(j+1)%a.length;mesh.quad(a[j],b[j],b[g],a[g],art)}}
 for(const [k,n] of [[0,mul(F,-1)],[rings.length-1,F]]){const y=FOOT[k][0],pts=rings[k],center={p:pos(0,y,-.048),n,uv:[0,y,-.048]};for(let j=0;j<pts.length;j++){let a={...pts[j],n},b={...pts[(j+1)%pts.length],n};mesh.tri(center,a,b,art)}}
 // Two low rectangular tread lugs per visible side. Built into the outsole;
 // low profile keeps the reference cleat silhouette, not a row of long teeth.
 for(const y of [-.045,.124])for(const s of [-1,1]){
  let w=.014,x=s*.037,z=-.084;const corners=[[x-w,y-.012],[x+w,y-.012],[x+w,y+.012],[x-w,y+.012]],top=corners.map(([a,b])=>({p:pos(a,b,z),n:U})),bottom=corners.map(([a,b])=>({p:pos(a,b,-.092),n:mul(U,-1)}));mesh.quad(...bottom,outsole);for(let k=0;k<4;k++){const j=(k+1)%4;mesh.quad(top[k],bottom[k],bottom[j],top[j],outsole)}
 }
 return {heel:pos(0,-.086,-.081),toe:pos(0,.205,-.078),ankle:l.ankle}
}
