// Shared mathematical football surface. Hand skeleton is wrapped around this
// actual leather ellipsoid; fingers are not straight meshes sent into the ball.
import {add,sub,mul,dot,norm,cross,len,twoBone,lerp} from './rig.js';
export const BALL_RADII={width:.073,length:.140};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const project=(v,L)=>sub(v,mul(L,dot(v,L)));
export function ballDistance(ball,pos){
 const v=sub(pos,ball.center),L=norm(ball.axis),z=dot(v,L),r=len(project(v,L));return Math.hypot(r/BALL_RADII.width,z/BALL_RADII.length)-1;
}
export function pushOutside(ball,pos,pad=.001){
 const v=sub(pos,ball.center),L=norm(ball.axis),z=dot(v,L),r=project(v,L),q=Math.hypot(len(r)/(BALL_RADII.width+pad),z/(BALL_RADII.length+pad));
 return q<1e-6?add(ball.center,mul(L,BALL_RADII.length+pad)):q<1?add(ball.center,mul(v,1/q)):pos;
}
function makeFit(p,ball,arm,side,one){
 const L=norm(ball.axis),toward=project(sub(arm.hand,ball.center),L);
 let D=norm(one?toward:project(add(mul(p.X,side*.95),mul(p.F,.16)),L));
 if(len(D)<.01)D=norm(project(p.X,L));
 let T=norm(cross(L,D));
 const desired=one?project(sub(arm.hand,arm.elbow),L):p.F;
 if(dot(T,desired)<0)T=mul(T,-1);
 // Thumb points to the anatomically radial side. Palm normal is inward.
 const f=norm(T),inward=mul(D,-1),across=mul(norm(cross(f,inward)),side);
 const axial=dot(across,L)<0?-1:1,baseZ=one?clamp(dot(sub(arm.hand,ball.center),L),-.035,.035):0;
 const S=p.build==='power'?1.08:p.build==='lean'?.98:1.025;
 const map=(x,y,depth)=>{const z=clamp(baseZ+x*S*axial,-.118,.118),a=-.77+(y*S+.009)/.091,radial=add(mul(D,Math.cos(a)),mul(T,Math.sin(a))),r=BALL_RADII.width*Math.sqrt(1-(z/BALL_RADII.length)**2),surf=add(ball.center,add(mul(L,z),mul(radial,r))),N=norm(add(mul(radial,r/(BALL_RADII.width**2)),mul(L,z/(BALL_RADII.length**2))));return add(surf,mul(N,depth))};
 const center=map(0,0,.026),forward=norm(sub(map(0,.018,.026),center)),palmN=norm(sub(map(0,0,0),center)),thumb=mul(norm(cross(forward,palmN)),side);
 return {map,center,forward,normal:palmN,thumb,ball,S,side};
}
// V35 protected carry. Work in the player's chest frame, not the camera or
// global vertical. The packing angle is measured between each upper arm and
// the downward rib-cage axis. A fixed two-bone solve preserves arm length.
const UPPER=.315,LOWER=.275,COS45=Math.cos(Math.PI/4);
const angle=(u,down)=>Math.acos(clamp(dot(norm(u),down),-1,1))*180/Math.PI;
export function elbowAngle(p,arm){return angle(sub(arm.elbow,arm.shoulder),mul(p.spineSection(.32).U,-1))}
function elbowSolve(p,arm,wrist,side,ground){
 const chest=p.spineSection(.32),down=mul(chest.U,-1),out=mul(chest.X,side),axis=norm(sub(wrist,arm.shoulder));
 let ref=norm(project(down,axis));if(len(ref)<.01)ref=norm(project(out,axis));
 const perp=norm(cross(axis,ref));let best=null;
 // Sample the possible elbow circle. Choose the most rib-hugging solution
 // that clears the garments and turf, without stretching either segment.
 for(let j=0;j<48;j++){
  const t=j*2*Math.PI/48,pole=add(mul(ref,Math.cos(t)),mul(perp,Math.sin(t))),[e,h]=twoBone(arm.shoulder,wrist,UPPER,LOWER,pole),v=sub(e,arm.shoulder),a=angle(v,down);
  const sideDist=dot(sub(e,p.spineSection(.19).C),out),minSide=.158*p.width+.040;
  const outer=Math.max(0,sideDist-.275*p.width),inner=Math.max(0,minSide-sideDist),floor=ground?Math.max(0,.047-e[2])+Math.max(0,.037-h[2]):0;
  const score=Math.max(0,a-42)*8+a*.06+inner*100+outer*15+floor*250+len(sub(h,wrist))*900;
  if(!best||score<best.score)best={elbow:e,hand:h,angle:a,score,reach:len(sub(h,wrist))};
 }
 return best;
}
function freeArm(p,a,i,ground){
 const chest=p.spineSection(.32),down=mul(chest.U,-1),side=i?1:-1,v=norm(sub(a.elbow,a.shoulder)),d=dot(v,down);
 if(d>=COS45&&(!ground||a.elbow[2]>=.047))return {...a,gripFit:null};
 let projected=norm(project(v,down));if(len(projected)<.01)projected=mul(chest.X,side);
 // Cap at 42 degrees, retaining front/back pumping direction. On the
 // ground the free arm can roll naturally through the shoulder.
 let best=null;for(const theta of [42,34,24,12,0])for(const rotate of [0,.24,-.24,.48,-.48,.85,-.85,1.57,-1.57,3.14]){
  const sideAxis=norm(cross(down,projected)),dir=norm(add(mul(down,Math.cos(theta*Math.PI/180)),mul(add(mul(projected,Math.cos(rotate)),mul(sideAxis,Math.sin(rotate))),Math.sin(theta*Math.PI/180))));
  const e=add(a.shoulder,mul(dir,UPPER)),fore=norm(sub(a.hand,a.elbow)),h=add(e,mul(fore,LOWER)),floor=ground?Math.max(0,.047-e[2])+Math.max(0,.037-h[2]):0;
  const outside=dot(sub(e,p.spineSection(.19).C),mul(chest.X,side)),score=len(sub(e,a.elbow))*3+floor*45+Math.max(0,.155*p.width-outside)*10;
  if(!best||score<best.score)best={elbow:e,hand:h,score}
 }
 return {...a,elbow:best.elbow,hand:best.hand,gripFit:null};
}
function protectedCarry(p,role,one){
 const chest=p.spineSection(.28),X=chest.X,F=chest.F,U=chest.U,ground=!!p.contactBall,contact=p.name.startsWith('contact_');
 // A standing runner clamps the long axis diagonally across the lower ribs.
 // When tackled retain the high-side placement and choose a reachable grip.
 const preferred=one?add(chest.C,add(mul(X,-.118*p.width),mul(F,.235*p.bulk))):add(chest.C,mul(F,.240*p.bulk));
 const original=ground?p.contactBall.center:preferred;
 const axis=ground?norm(p.contactBall.axis):one?norm(add(mul(X,.67),add(mul(U,.72),mul(F,.10)))):norm(add(mul(U,.91),mul(X,-.27)));
 const active=one?[0]:[0,1];
 let best=null;
 // Shared ball target search: small local shifts to ensure both hands can
 // stay on the leather and both elbows remain inside the 45-degree cone.
 for(const dx of [0,-.03,.03,-.06,.06])for(const dy of [0,.026,-.026,.052,-.052])for(const dz of [0,-.035,.035,-.07,.07]){
  const center=add(original,add(mul(X,dx),add(mul(F,dy),mul(U,dz)))),ball={center,axis},sol=[];
  if(ground&&center[2]<.085)continue;
  for(const i of active){
   const a=p.arms[i],side=i?1:-1;
   // Seed palm on outside face of the ball, with fingers curled around it.
   // This seed remains coherent through a running cycle.
   const seed=one?{...a,hand:add(center,add(mul(X,side*.10),mul(F,.035))),elbow:add(a.shoulder,mul(U,-UPPER))}:a;
   const fit=makeFit(p,ball,seed,side,one),r=elbowSolve(p,a,fit.center,side,ground);sol.push({...r,fit,i})
  }
  const score=sol.reduce((sum,r)=>sum+r.score,0)+Math.hypot(dx,dy,dz)*22;
  if(!best||score<best.score)best={ball,sol,score};
  if(dx===0&&dy===0&&dz===0&&sol.every(r=>r.angle<=38&&r.reach<.002)&&!ground)break;
 }
 if(!best)return null;
 const arms=p.arms.map((a,i)=>{const r=best.sol.find(r=>r.i===i);return r?{...a,elbow:r.elbow,hand:r.hand,gripFit:r.fit,handIntent:'ball'}:freeArm(p,a,i,ground)});
 return {...p,arms,ball:best.ball,ballGrip:one?'right':'both',protectedCarry:true};
}
// V36 high-and-tight cradle: the lower pole nests in the biceps/forearm
// pocket, the medial ball flank rests against the chest, and a longitudinal
// palm/finger wrap covers the forward/upper tip. All coordinates are anatomical.
const CRADLE_PROFILE={"lean":[-0.1711738,0.33598699,0.49249822,1.02163411,0.02552445,0.1219157,1.55659751,0.06570166],"balanced":[-0.17702375,0.35270272,0.48011708,1.07033076,0.00861515,0.13967992,1.55102848,0.08866943],"power":[-0.34658168,0.36612005,0.30186894,0.98837502,-0.0322551,0.17697338,2.34056942,0.10865693]};
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function capGrip(p,ball,D,phi,side=-1){
 const L=norm(ball.axis);D=norm(project(D,L));const T=norm(cross(L,D)),S=p.build==='power'?1.08:p.build==='lean'?.98:1.025;
 // Follow a meridian up and over the end of the ball; fingers reach around
 // the tip rather than grasping the middle like a quarterback about to pass.
 const map=(x,y,depth)=>{
  const lat=clamp(phi+y*S/.106,-1.42,2.00),theta=-side*x*S/.069,radial=add(mul(D,Math.cos(theta)),mul(T,Math.sin(theta))),rr=BALL_RADII.width*Math.cos(lat),z=BALL_RADII.length*Math.sin(lat);
  const surface=add(ball.center,add(mul(radial,rr),mul(L,z))),N=norm(add(mul(radial,rr/(BALL_RADII.width**2)),mul(L,z/(BALL_RADII.length**2))));
  return add(surface,mul(N,depth));
 };
 const center=map(0,0,.026),forward=norm(sub(map(0,.018,.026),center)),normal=norm(sub(map(0,0,0),center)),thumb=mul(norm(cross(forward,normal)),side);
 return {map,center,forward,normal,thumb,ball,S,side,tip:true};
}
function cradleTarget(p,i=0){
 const a=p.arms[i],s=i===0?1:-1,q=p.spineSection(.28),[ex,ey,fx,fy,ax,ay,rot,phi]=CRADLE_PROFILE[p.build]||CRADLE_PROFILE.balanced;
 const vec=(x,y,z)=>add(add(mul(q.X,x*s),mul(q.F,y)),mul(q.U,z));
 const e=add(a.shoulder,mul(norm(vec(ex,ey,-1)),UPPER)),A=norm(vec(fx,fy,1)),h=add(e,mul(A,LOWER)),L=norm(vec(fx+ax,fy+ay,1)),D=norm(project(vec(Math.cos(rot),Math.sin(rot),0),L)),rr=BALL_RADII.width*Math.cos(phi),z=BALL_RADII.length*Math.sin(phi),N=norm(add(mul(D,rr/(BALL_RADII.width**2)),mul(L,z/(BALL_RADII.length**2))));
 const ball={center:sub(h,add(add(mul(D,rr),mul(L,z)),mul(N,.026))),axis:L},fit=capGrip(p,ball,D,phi,i?1:-1);
 return {ball,D,phi,i,arm:{...a,elbow:e,hand:h,gripFit:fit,handIntent:'ball'}};
}
function finishCradle(p,target,cover=false){
 const {ball,i,arm}=target;
 const arms=p.arms.map((a,j)=>{
  if(j===i)return arm;
  if(cover){const fit=makeFit(p,ball,a,j?1:-1,false),r=elbowSolve(p,a,fit.center,j?1:-1,!!p.contactBall);if(r.angle<44.5&&r.reach<.003)return {...a,elbow:r.elbow,hand:r.hand,gripFit:fit,handIntent:'ball'}}
  return freeArm(p,a,j,!!p.contactBall)
 });
 return {...p,arms,ball,ballGrip:i?'left':'right',protectedCarry:true,cradle:{side:i,phase:'locked'}};
}
function receiveAndCradle(p,kind,stage){
 const u=clamp((stage-1)/9,0,1),t=ease(u/.72),q=p.spineSection(.32),target=cradleTarget(p);
 if(u>=.999)return finishCradle(p,target);
 const high=kind==='high',exchange=kind==='exchange';
 // The catch is presented to both open hands before the ball is transferred.
 // Absorb into the sternum, rotate, then guide the opposite hand away.
 const start=p.loc(0,exchange?.31:high?.31:.43,exchange?.26:high?.59:.39);
 const startAxis=norm(add(mul(q.U,high?.94:.74),mul(q.F,high?.22:.62)));
 const ball={center:lerp(start,target.ball.center,t),axis:norm(lerp(startAxis,target.ball.axis,t))};
 const D=norm(project(lerp(add(mul(q.X,-.90),mul(q.F,.55)),target.D,t),ball.axis)),phi=target.phi*t-.18*(1-t);
 let rightFit,leftFit;
 const fits=()=>{rightFit=capGrip(p,ball,D,phi,-1);leftFit=makeFit(p,ball,p.arms[1],1,false)};fits();
 for(let it=0;it<8;it++){
  let shift=[0,0,0],cnt=0;for(const [i,f] of [[0,rightFit],[1,leftFit]]){if(i===1&&u>.70)continue;const v=sub(f.center,p.arms[i].shoulder),l=len(v);if(l>.577){shift=add(shift,mul(v,-(l-.577)/l));cnt++}}
  if(!cnt)break;ball.center=add(ball.center,mul(shift,1/cnt));fits()
 }
 const arms=p.arms.map((a,i)=>{
  if(i===0){const desired=lerp(sub(a.elbow,a.shoulder),sub(target.arm.elbow,a.shoulder),t),[elbow,hand]=twoBone(a.shoulder,rightFit.center,UPPER,LOWER,desired);return {...a,elbow,hand,gripFit:rightFit,handIntent:'ball'}}
  const release=ease((u-.54)/.46),free=freeArm(p,a,i,false),goal=lerp(leftFit.center,free.hand,release),pole=lerp(sub(a.elbow,a.shoulder),sub(free.elbow,a.shoulder),release);
  let [elbow,hand]=twoBone(a.shoulder,goal,UPPER,LOWER,pole);
  return {...a,elbow,hand,gripFit:release<.07?leftFit:null,open:release<.65,relaxed:release>=.65,handIntent:release>=.65?'relax':null};
 });
 return {...p,arms,ball,ballGrip:u<.6?'both':'right',protectedCarry:t>.999,receivePhase:u,cradle:t>.999?{side:0,phase:'locked'}:null};
}

export function fitBallHands(p,role){
 if(!p.ball)return p;
 if(p.transferProgress>0||p.extendTrial>0){
  const t=p.transferProgress||p.extendTrial,a=cradleTarget(p,0),b=cradleTarget(p,1);
  if(p.transferProgress===1)return finishCradle(p,b);
  let center=p.extendTrial?lerp(a.ball.center,add(p.arms[0].hand,mul(p.up,.07)),t):add(lerp(a.ball.center,b.ball.center,t),mul(p.F,.14*Math.sin(Math.PI*t)));
  const ball={center,axis:norm(lerp(a.ball.axis,b.ball.axis,t))};
  const arms=p.arms.map((arm,j)=>{
   if(p.extendTrial&&j)return arm;
   const side=j?1:-1,fit=makeFit(p,ball,arm,side,!!p.extendTrial),[elbow,hand]=twoBone(arm.shoulder,fit.center,.315,.275,sub(arm.elbow,arm.shoulder));
   return {...arm,elbow,hand,gripFit:fit,handIntent:'ball'}
  });
  return {...p,ball,arms}
 }
 const n=p.motionName||p.name,carry=/^(run|stride|cut|routecut|brakestep|brake_ball|walk_ball|hold)/.test(n)||/^(run|stride|cut|routecut)/.test(p.name);
 const one=p.ballGrip==='right'||carry||p.name==='throw_windup'||/^qb_throw/.test(n);
 // Keep throwing mechanics and the reach for a handoff free; protect only
 // the actual carrying / secure phases (including a QB set in the pocket).
 const transfer=/^(throw_windup|passload_|qb_throw|qb_exchange|handoff_)/.test(n)||p.name==='throw_windup';
 const eligible=['RB','WR','DB','CB','TE','FB','S','LB'].includes(role);
 if(eligible&&p.receive)return receiveAndCradle(p,p.receive[0],p.receive[1]);
 if(eligible&&!transfer&&!p.eventGrip){
  // When upright or entering contact, keep the same right-sided cradle.
  // At a prone/side landing V34's grounded high-side mesh remains authoritative
  // if the locked cradle would put the leather or hand through the turf.
  const tgt=cradleTarget(p),b=tgt.ball,radius=Math.hypot(BALL_RADII.length*b.axis[2],BALL_RADII.width*Math.sqrt(Math.max(0,1-b.axis[2]**2)));
  if(!p.contactBall||b.center[2]-radius>.018&&tgt.arm.elbow[2]>.055&&tgt.arm.hand[2]>.055)return finishCradle(p,tgt,p.name.startsWith('contact_'));
 }
 if(!transfer&&!p.eventGrip){const q=protectedCarry(p,role,one);if(q)return q;}
 let ball={...p.ball,center:p.ball.center.slice(),axis:norm(p.ball.axis)};
 // Pocket and secure: ball is in front of the palms, not between the wrists.
 // Set both hands on opposite flanks; angle the ball slightly rather than
 // letting a perfectly upright football obscure all fingers.
 if(!one){
  let mid=lerp(p.arms[0].hand,p.arms[1].hand,.5);
  ball.center=add(add(mid,mul(p.F,.074)),mul(p.up,.045));
  ball.axis=norm(add(mul(p.up,.88),add(mul(p.F,.32),mul(p.X,-.24))));
 }else{
  const a=p.arms[0],F=norm(sub(a.hand,a.elbow));
  if(carry||role!=='QB')ball.center=add(add(a.hand,mul(F,.078)),mul(p.X,.044));
  else ball.center=add(add(a.hand,mul(F,.070)),mul(p.F,.025));
 }
 if(p.contactBall){ball.center=p.contactBall.center.slice();ball.axis=norm(p.contactBall.axis)}
 // Keep the requested wrist target within the fixed arm reach. Usually no
 // correction is needed, but long exchange / diving poses may need a small
 // inward translation of the ball. Both wrists share the same ball centre.
 for(let it=0;it<4;it++){let shift=[0,0,0],n=0;for(let i=0;i<(one?1:2);i++){const arm=p.arms[i],fit=makeFit(p,ball,arm,i?1:-1,one),d=sub(fit.center,arm.shoulder),l=len(d);if(l>.582){shift=add(shift,mul(d,-(l-.582)/l));n++}}if(!n)break;ball.center=add(ball.center,mul(shift,1/n))}
 const arms=p.arms.map((arm,i)=>{
  if(one&&i!==0)return {...arm,gripFit:null};
  const side=i?1:-1,fit=makeFit(p,ball,arm,side,one),pole=sub(arm.elbow,arm.shoulder),[elbow,hand]=twoBone(arm.shoulder,fit.center,.315,.275,pole);
  return {...arm,elbow,hand,gripFit:fit,handIntent:'ball'};
 });
 return {...p,arms,ball,ballGrip:one?'right':'both'};
}
