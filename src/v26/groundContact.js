import {neutralGear} from './rosterAppearance.js';
// V34. A coordinated two-body contact solve in the carrier's body-relative
// horizontal coordinate system. Gameplay positions remain authoritative.
// Torso/hip floor support is independent of the ankle and hand contacts.
import {rig,add,sub,mul,norm,len,dot,cross,lerp,twoBone,deg} from './rig.js';
import {torsoProfile,waistScaleFor} from './torso.js';
import {tacklePhases} from './tackleMotion.js';
import {footBasis,supportHeight} from './footRig.js';
import {buildPlayer} from './player.js';
import {Mesh,renderMesh} from './raster.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},Z=[0,0,1];
const yawRot=a=>{const c=Math.cos(deg(a)),s=Math.sin(deg(a));return ([x,y,z])=>[x*c+y*s,-x*s+y*c,z]};
const pitchRot=a=>{let c=Math.cos(deg(a)),s=Math.sin(deg(a));return ([x,y,z])=>[x,y*c+z*s,-y*s+z*c]};
const bankRot=a=>{let c=Math.cos(deg(a)),s=Math.sin(deg(a));return ([x,y,z])=>[x*c+z*s,y,-x*s+z*c]};
const horiz=v=>norm([v[0],v[1],0]);
const basis=(f,x)=>{f=norm(f);x=norm(sub(x,mul(f,dot(x,f))));return {F:f,X:x,U:norm(cross(x,f))}};
const verts=mesh=>{const vs=new Set();for(const t of mesh.tris)for(const v of [t.a,t.b,t.c])vs.add(v);return [...vs]};
function moveRig(p,rotate,center){
 const point=v=>add(center,rotate(sub(v,p.hip))),dir=v=>rotate(v),oldSection=p.spineSection,oldLoc=p.loc;
 const q={...p,hip:point(p.hip),loc:(x,y,z)=>point(oldLoc(x,y,z)),spineSection:z=>{const s=oldSection(z);return {C:point(s.C),X:dir(s.X),F:dir(s.F),U:dir(s.U)}},head:point(p.head),neck:point(p.neck),headAxis:dir(p.headAxis||norm(lerp(p.up,Z,p.headUpright??.62))),neckPath:p.neckPath?.map(point),up:dir(p.up),X:dir(p.X),F:dir(p.F),HU:dir(p.HU),HX:dir(p.HX),HF:dir(p.HF)};
 q.arms=p.arms.map(a=>({...a,shoulder:point(a.shoulder),elbow:point(a.elbow),hand:point(a.hand)}));
 q.legs=p.legs.map(l=>{const b=footBasis(l);return {...l,hip:point(l.hip),knee:point(l.knee),ankle:point(l.ankle),basisOverride:{X:dir(b.X),F:dir(b.F),U:dir(b.U)}}});
 if(p.ball)q.ball={center:point(p.ball.center),axis:dir(p.ball.axis)};
 return q;
}
function translateRig(p,delta){return moveRig(p,v=>v,add(p.hip,delta))}
function surface(p,z,theta){
 const q=torsoProfile(p,z,waistScaleFor(p.build)),a=Math.cos(theta),b=Math.sin(theta),pow=x=>Math.sign(x)*Math.pow(Math.abs(x),2/q.exponent),x=q.width*pow(a),y=(b>=0?q.front:q.back)*pow(b),pos=p.loc(x/p.width,y,z),s=p.spineSection(z),N=norm(add(mul(s.X,a/q.width),mul(s.F,b/(b>=0?q.front:q.back))));
 return {pos,N,section:s};
}
function coreLow(p){
 let low=Infinity;
 for(let z=.079;z<=.51;z+=.025)for(let i=0;i<24;i++)low=Math.min(low,surface(p,z,i*Math.PI/12).pos[2]);
 // Wide glute/pelvis shell and helmet, not the feet or hands, locate the body.
 const pelvisRadius=[.190*p.width,.151*p.bulk,.105],pel=p.hip;
 low=Math.min(low,pel[2]-Math.hypot(p.HX[2]*pelvisRadius[0],p.HF[2]*pelvisRadius[1],p.HU[2]*pelvisRadius[2]),p.head[2]-(.150+.020*Math.abs(p.F[2])));
 for(const a of p.arms)low=Math.min(low,a.shoulder[2]-.091*p.bulk);
 return low;
}
function uprightRig(role,build,kind,actor,u,yaw,xy,driveAngle=null){
 const stage=Math.min(12,Math.max(1,1+Math.round(u*11))),pose='contact_'+kind+'_'+actor+'_'+stage,raw=rig(pose,build,{role});
 const phase=tacklePhases(u),f=actor==='car'?phase.carFall:phase.defFall,side=kind==='sideleft'?-1:1;
 // The long axis (not merely shoulder tilt) is brought parallel with turf.
 const axial=norm(sub(raw.head,raw.hip)),initial=Math.atan2(axial[1],axial[2])*180/Math.PI;
 const target=actor==='car'?(kind==='front'?-88:kind==='rear'?89:12):72;
 const pitch=(target-initial)*f,roll=actor==='car'&&kind.startsWith('side')?-side*79*f:actor==='def'?(kind.startsWith('side')?side*19:19)*f:0;
 const pr=pitchRot(pitch),br=bankRot(roll);
 // Steer each torso into the same impact vector as its base gives way.
 // Allow the defender to land slightly across the runner, still wrapping.
 let steer=0;
 if(driveAngle!=null&&f>.15){
  const v=br(pr(axial)),direction=Math.atan2(v[0],v[1])*180/Math.PI;
  const bias=actor==='def'?(kind==='sideleft'?9:-9):0;
  steer=(((driveAngle+bias-yaw-direction+540)%360)-180)*sm((f-.15)/.78);
 }
 const yr=yawRot(yaw+steer),rot=v=>yr(br(pr(v)));
 let p=moveRig(raw,rot,[xy[0],xy[1],raw.hip[2]]);
 const support=p.hip[2]-coreLow(p)+.003;
 const tuckSupport=actor==='def'?.026*f:0;
 const height=Math.max(support,raw.hip[2]*(1-f)+(support+tuckSupport)*f);
 p=translateRig(p,[0,0,height-p.hip[2]]);
 // Blend actual legs into a ground-supported posture. In contrast to rotating
 // a standing figure, the shins/feet and knees independently find the turf.
 const axis=horiz(sub(p.head,p.hip)),sideAxis=norm(cross(axis,Z)),prone=actor==='def'||kind==='rear';
 p.legs=p.legs.map((l,i)=>{
  const s=i===0?-1:1,oldB=footBasis(l),finalF=norm(add(mul(axis,prone?-1:.55),add(mul(sideAxis,s*.25),mul(Z,prone?.07:.80)))),finalX=norm(cross(finalF,Z));
  const B=basis(lerp(oldB.F,finalF,f),lerp(oldB.X,finalX,f));
  const newL={...l,basisOverride:B,footFlex:l.footFlex*(1-f),footTilt:0,footBank:0,footYaw:0,contact:f>.7};
  const endLeg=actor==='def'?(i===0?.73:.40):(prone?.74:.66)+(i===0?-.045:.035);
  const ankleEnd=add(p.hip,add(mul(axis,-endLeg),mul(sideAxis,s*(actor==='def'?.20:kind.startsWith('side')?.135:.14))));
  ankleEnd[2]=supportHeight(newL)+.008+(i===1&&kind.startsWith('side')&&actor==='car'?.065:0);
  const goal=lerp(l.ankle,ankleEnd,f);
  goal[2]=Math.max(supportHeight(newL)+.005,goal[2]);
  const early=sub(l.knee,l.hip),late=actor==='def'&&i===1?norm(add(mul(axis,.7),add(mul(sideAxis,s*.5),mul(Z,-.30)))):prone?norm(add(mul(sideAxis,s*.62),mul(Z,.32))):norm(add(mul(Z,.92),mul(sideAxis,s*.24)));
  let pole=norm(lerp(norm(early),late,f)),[knee,ankle]=twoBone(l.hip,goal,.435,.420,pole);
  if(knee[2]<.066){pole=norm(add(pole,mul(Z,.75)));[knee,ankle]=twoBone(l.hip,goal,.435,.420,pole)}
  return {...newL,knee,ankle};
 });
 // In the final half of a side or prone fall, the carrier uses the high-side
 // arm to retain the football instead of letting the ball prop up the torso.
 if(actor==='car'&&p.ball){
  const chest=p.spineSection(.29),high=kind==='rear'?Z:kind.startsWith('side')?Z:chest.F;
  const mid=kind==='rear'?add(chest.C,add(mul(chest.X,-.16),mul(Z,.11))):add(chest.C,mul(norm(high),.20));
  p.arms=p.arms.map((a,i)=>{
   const s=i===0?-1:1,target=kind==='rear'&&i===1?add(chest.C,add(mul(chest.X,.22),mul(Z,-.04))):add(mid,mul(chest.X,s*.075)),goal=lerp(a.hand,target,f);
   goal[2]=Math.max(.075,goal[2]);let [elbow,hand]=twoBone(a.shoulder,goal,.315,.275,add(mul(chest.X,s*.65),mul(Z,.55)));
   if(elbow[2]<.035)[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,add(mul(chest.X,s*.42),Z));
   return {...a,elbow,hand};
  });
  p.ball={center:mid,axis:chest.U};p.ballGrip=kind==='rear'&&f>.45?'right':'both';if(f>.45)p.contactBall={center:mid,axis:chest.U};
 }
 return {p,f,pose};
}
function surfaceProjector(p,z0){
 return v=>{
  // Locate the garment's cross section nearest the point. Project inside
  // points radially out of the actual superellipse, maintaining clearance.
  let z=z0;for(let j=0;j<3;j++){const s=p.spineSection(z);z=clamp(z+dot(sub(v,s.C),s.U),.081,.448)}
  const s=p.spineSection(z),d=sub(v,s.C),x=dot(d,s.X),y=dot(d,s.F),h=dot(d,s.U),q=torsoProfile(p,z,waistScaleFor(p.build)),rx=q.width+.004,ry=(y>=0?q.front:q.back)+.004,k=(Math.abs(x/rx)**q.exponent+Math.abs(y/ry)**q.exponent)**(1/q.exponent);
  if(k>=1||Math.abs(h)>.042)return v;
  if(k<.01)return add(s.C,mul(s.F,ry));
  return add(s.C,add(add(mul(s.X,x/k),mul(s.F,y/k)),mul(s.U,h)));
 }
}
function wrapArms(def,car,u,role,kind){
 const q=sm((u-.02)/.25),z0=role==='LB'?.205:.155,section=car.spineSection(z0),toward=sub(def.spineSection(.26).C,section.C);
 const angle=Math.atan2(dot(toward,section.F),dot(toward,section.X));
 const point=(a,z,sign)=>{const s=surface(car,z,a),n=s.N,t=norm(sub(surface(car,z,a+sign*.07).pos,s.pos)),w=add(add(s.pos,mul(n,.039)),mul(t,-.048));return {w,n,t,a,z}};
 const pair=[-.9,.9].map(sign=>point(angle+sign*(.55+.42*q),z0+(sign>0?.035:0),Math.sign(sign)));
 const cost=(a,b)=>len(sub(def.arms[0].shoulder,a.w))+len(sub(def.arms[1].shoulder,b.w));
 if(cost(pair[1],pair[0])<cost(pair[0],pair[1]))pair.reverse();
 let errors=[],targets=[];
 const arms=def.arms.map((a,i)=>{
  let hit=pair[i],sgn=hit.a-angle<0?-1:1,min=Infinity;
  // Keep the original contact coordinates where reachable; when falling,
  // slide only a short distance along the garment rather than stretch a limb.
  for(const da of [0,-.22,.22,-.44,.44,-.66,.66,-.88,.88])for(const dz of [0,-.045,.045,-.09,.09]){
   const cand=point(hit.a+da,clamp(hit.z+dz,.085,.325),sgn);
   const reach=Math.max(0,len(sub(cand.w,a.shoulder))-.578),floor=Math.max(0,.045-cand.w[2]),nearOther=targets[0]?Math.max(0,.13-len(sub(cand.w,targets[0].w))):0;
   const score=reach*9+floor*8+nearOther*7+Math.abs(da)*.045+Math.abs(dz)*.34;
   if(score<min){min=score;pair[i]=cand}
  }
  hit=pair[i];targets.push(hit);
  const g=lerp(a.hand,hit.w,.61+.39*q);g[2]=Math.max(.042,g[2]);let pole=norm(add(mul(def.X,i===0?-.70:.70),mul(Z,.50)));
  let [elbow,hand]=twoBone(a.shoulder,g,.315,.275,pole);
  if(elbow[2]<.045)[elbow,hand]=twoBone(a.shoulder,g,.315,.275,add(pole,Z));
  errors.push(len(sub(hand,hit.w)));
  return {...a,elbow,hand,handIntent:'wrap',open:false,relaxed:false,contactNormal:mul(hit.n,-1),contactFinger:hit.t,contactSurface:surfaceProjector(car,hit.z)};
 });
 return {p:{...def,arms},errors,targets};
}
export function solveContactPair(d){
 const c=d.pair,u=clamp((c.stage-1)/15),kind=c.type,angle=c.angle,phase=tacklePhases(u);
 const approach=yawRot(angle),toward=approach([0,1,0]),side=approach([1,0,0]);
 // Before the whistle, the engine has already applied forward yards. Only
 // after the visual loss of base do we add a local directional displacement.
 // This is an animation offset, not a new yardage or gameplay result.
 const spill=.065*phase.impact+.09*phase.drive+.31*phase.carFall;
 const carShift=add(mul(toward,spill),mul(side,.06*phase.carFall));
 const carRes=uprightRig(d.role,d.build,kind,'car',u,0,carShift,angle);
 let car=carRes.p;car.ball=d.ball?car.ball:null;
 const fall=carRes.f;
 // Contact gap closes through impact, then the defender drives his hips
 // through the hit and follows only AFTER the carrier loses his footing.
 // Late offset gives space for the defender to finish beside/on the runner.
 const massGap=.035*(car.bulk-1);
 const gap=(kind==='rear'?.91:kind.startsWith('side')?.85:.88)+massGap-.15*phase.impact-.095*phase.drive-.135*phase.carFall-.055*phase.defFall;
 const flank=(kind==='sideleft'?-1:1)*(.11*phase.drive+.18*phase.defFall);
 let defXY=add(carShift,add(mul(toward,-gap),mul(side,flank)));
 const dd=c.def;
 let defRes=uprightRig(dd.role,dd.build,kind,'def',u,angle,defXY,angle);
 // Prevent shoulder/hip interpenetration by moving the defender only along
 // the approach axis. The two hands are then re-solved against the garment.
 for(let it=0;it<3;it++){
  let shift=0;
  for(const dz of [.11,.32,.48])for(const cz of [.07,.24,.40]){
   const a=defRes.p.spineSection(dz).C,b=car.spineSection(cz).C,delta=sub(a,b),sep=len(delta),radius=(dz<.15?.275:.295)*Math.max(.94,(car.bulk+defRes.p.bulk)/2);
   if(sep<radius)shift=Math.max(shift,radius-sep);
  }
  if(shift<.008)break;
  defXY=add(defXY,mul(toward,-shift*.82));defRes=uprightRig(dd.role,dd.build,kind,'def',u,angle,defXY,angle);
 }
 const wrapped=wrapArms(defRes.p,car,u,dd.role,kind);
 return {car,def:wrapped.p,handErrors:wrapped.errors,targets:wrapped.targets,fall,u};
}
export function lookFor(d){return {...neutralGear,gloves:d.role==='QB'?'none':'white',skinTone:d.skin,...d.appearance,position:d.role,build:d.build,number:d.number??0,fieldNumbers:d.number==null?'off':'mapped'}}
function minHeight(vs){let m=Infinity;for(const v of vs)m=Math.min(m,v.p[2]);return m}
export function groundMesh(mesh,fall){
 // Exact vertex floor collision. A few millimetres of cloth/sock compression
 // are permissible; never turn a downward hand into a rigid body lift.
 // Late poses retain their pelvis/torso contact instead of floating above turf.
 const vs=verts(mesh),low=minHeight(vs),floor=.004;
 let compressed=0,maxDepth=0;
 for(const v of vs)if(v.p[2]<floor){maxDepth=Math.max(maxDepth,floor-v.p[2]);v.p=[v.p[0],v.p[1],floor];compressed++}
 return {low,compressed,maxDepth,min:minHeight(vs)};
}
function metrics(mesh,p,fall){
 const vs=verts(mesh),torso=new Set();for(const t of mesh.tris)if(t.m.tag==='torso'||['pants','jersey'].includes(t.m.kind))for(const v of [t.a,t.b,t.c])torso.add(v);
 return {lowest:minHeight(vs),coreLowest:coreLow(p),hip:p.hip[2],chest:p.spineSection(.34).C[2],head:p.head[2],torsoLowest:minHeight(torso),down:fall>.99};
}
export function buildContactMesh(d){
 const pair=solveContactPair(d),opts={team:d.team||'NYG',kit:d.kit,rigOverride:pair.car,pose:pair.car.name},a=buildPlayer(lookFor(d),opts),dd=d.pair.def,b=buildPlayer(lookFor(dd),{...opts,team:dd.team||d.team||'NYG',kit:dd.kit,rigOverride:pair.def,pose:pair.def.name});
 const before=[metrics(a.mesh,pair.car,pair.fall),metrics(b.mesh,pair.def,pair.fall)],ground=[groundMesh(a.mesh,pair.fall),groundMesh(b.mesh,pair.fall)];
 const mesh=new Mesh();for(const t of a.mesh.tris)mesh.tris.push(t);for(const t of b.mesh.tris)mesh.tris.push(t);
 return {mesh,pair,before,ground,a,b};
}
export function renderContactPair(d,native){const data=buildContactMesh(d);return renderMesh(data.mesh,{...native,yaw:d.yaw})}

export function buildSoloGround(d){const kind=d.contactKind||(d.ball?'front':'rear'),actor=d.contactActor||(d.ball?'car':'def'),q=uprightRig(d.role,d.build,kind,actor,clamp((d.ground-1)/15),0,[0,0]);if(!d.ball)q.p.ball=null;const a=buildPlayer(lookFor(d),{team:d.team||'NYG',kit:d.kit,pose:q.pose,rigOverride:q.p});groundMesh(a.mesh,q.f);return a.mesh}

// V45 renders each participant from the SAME pair solve. Store the anchor
// separately so the live renderer can use normal sprite depth sorting.
export function renderContactActor45(d,native){
 const base={...d.contact45.carrier,ball:true,pair:{type:d.contact45.kind,angle:d.contact45.angle,stage:d.ground,def:d.contact45.defender}};
 const pair=solveContactPair(base),p=d.contact45.actor==='car'?pair.car:pair.def;
 const profile=d.contact45.actor==='car'?base:d.contact45.defender;
 const {mesh}=buildPlayer(lookFor(profile),{team:profile.team,kit:profile.kit,pose:p.name,rigOverride:p});
 groundMesh(mesh,pair.fall);
 const anchor=[p.hip[0],p.hip[1]],points=new Set();
 for(const t of mesh.tris)for(const v of [t.a,t.b,t.c])points.add(v.p);
 for(const v of points){v[0]-=anchor[0];v[1]-=anchor[1]}
 return {...renderMesh(mesh,{...native,yaw:d.yaw}),contactOffset:anchor,handErrors:pair.handErrors};
}
