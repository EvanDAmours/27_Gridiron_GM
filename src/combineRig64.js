import {rig,blendRig,twoBone,add,sub,mul,norm,lerp} from './v26/rig.js';
import {interactionRig45} from './v26/interactionRig45.js';
import {supportHeight} from './v26/footRig.js';
const C=x=>Math.max(0,Math.min(1,x)),S=x=>C(x)**2*(3-2*C(x));
export const combineCounts={stand:1,tip:9,receive:32,run:24,cut:16,set:8,crouch:12,land:12,jump:20,throw:24,catch:16,hit:12,bench:32};
function transform(p,R,offset){
 const P=v=>add(R(v),offset),V=R,loc=p.loc,spine=p.spineSection;
 return {...p,hip:P(p.hip),head:P(p.head),neck:P(p.neck),neckPath:p.neckPath?.map(P),headAxis:p.headAxis?V(p.headAxis):undefined,up:V(p.up),X:V(p.X),F:V(p.F),HU:V(p.HU),HX:V(p.HX),HF:V(p.HF),loc:(...a)=>P(loc(...a)),spineSection:z=>{const q=spine(z);return {...q,C:P(q.C),U:V(q.U),X:V(q.X),F:V(q.F)}},arms:p.arms.map(a=>({...a,shoulder:P(a.shoulder),elbow:P(a.elbow),hand:P(a.hand)})),legs:p.legs.map(l=>({...l,hip:P(l.hip),knee:P(l.knee),ankle:P(l.ankle)})),ball:p.ball?{...p.ball,center:P(p.ball.center),axis:V(p.ball.axis)}:null};
}
export function combinePose55(kind,u,appearance){
 const build=appearance.build||'balanced',role=appearance.position||'WR',R=n=>rig(n,build,{role}),mix=(a,b,t)=>blendRig(a,b,C(t),'combine55',{ball:'none'});
 const seq=(name,n,t=u)=>{let q=C(t)*(n-1),j=Math.floor(q);return mix(R(name+'_'+(j+1)),R(name+'_'+(Math.min(n-1,j+1)+1)),q-j)};
 let p=R('model_stand');
 if(kind==='run'){const q=u*24,j=Math.floor(q)%24;p=mix(R('runhuman_'+(j+1)),R('runhuman_'+((j+1)%24+1)),q-Math.floor(q))}
 // Two full running strides. Arms gather in front of the chest while the legs continue.
 if(kind==='receive'){
  const phase=(u*2+.08)%1
  p=combinePose55('run',phase,appearance).p
  const reach=S((u-.21)/.26)*(1-S((u-.51)/.22))
  const hands=S((u-.16)/.29)*(appearance.keepBall?1:1-S((u-.78)/.22))
  const tuck=S((u-.5)/.25),track=S(u/.26)*(1-S((u-.54)/.32))
  const side=appearance.routeSide||1
  p.headTurn=(p.headTurn||0)-side*(appearance.keepBall?78:57)*track
  // Turn two open palms toward the arriving pass, then draw the ball
  // down and across the sternum while the run cycle continues.
  const center=add(p.hip,[side*(.105+.043*reach)-.125*tuck,.479+.166*reach,.334+.172*reach-.048*tuck])
  if(!appearance.tip&&u>=.5&&(appearance.keepBall||u<25/31)){
   p.name=p.motionName="combine_receive"
   p.eventGrip=true
   p.ballGrip='both'
   p.contactBall=p.ball={center,axis:norm([side*(.25+.28*reach),appearance.keepBall?-.66:.64,.74-.40*reach])}
  }
  p.arms=p.arms.map((a,i)=>{
   const sign=i?1:-1
   const aim=add(center,[sign*(.102+.055*(1-reach)*(1-tuck)),-.048,-.026])
   const goal=lerp(a.hand,aim,hands)
   const [elbow,hand]=twoBone(a.shoulder,goal,.315,.275,[sign*.47,.08,-.9])
   return {...a,elbow,hand,open:hands>.48&&u<.51,handIntent:hands>.48?(u<.5?'press':'wrap'):'relax'}
  })
 }
 if(kind==='cut')p=seq('routecut_left',8);
 if(kind==='set')p=seq('ready_'+(/^(QB|RB|WR|OL|DL|LB|DB|TE)$/.test(role)?role:'WR'),8);
 if(kind==='crouch'||kind==='land')p=mix(R('model_stand'),R('stance_RB'),kind==='land'?1-S(u):S(u));
 if(kind==='jump'){
  p=mix(R('stance_RB'),R('model_stand'),S(u/.25)*(1-S((u-.80)/.20)));const reach=S((u-.12)/.25)*(1-S((u-.72)/.28));
  p.arms=p.arms.map((a,i)=>{const goal=lerp(a.hand,add(a.shoulder,[(i?1:-1)*.08,.06,.55]),reach),[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,[(i?1:-1)*.7,-.2,.2]);return {...a,elbow,hand,open:true}});
  p.legs=p.legs.map(l=>({...l,contact:false}));
 }
 if(kind==='throw'){
  // Align sample 11 with forward extension, not the back of the windup.
  const f=u*23
  p=f<6?mix(R('throw_set'),R('throw_windup'),S(f/6)):
    f<=11?mix(R('throw_windup'),R('throw_release'),S((f-6)/5)):
    mix(R('throw_release'),R('model_stand'),S((f-11)/12))
  p.ball=null
  // Stride into the delivery. Keep the plant fixed through deceleration.
  const stride=S((f-4)/5),drive=S((f-7)/5),step=S((f-12)/8)
  if(f>11)p=transform(p,v=>v,[0,.068*S((f-11)/12),-.062*S((f-11)/12)])
  p.legs=p.legs.map((leg,i)=>{
   const lift=i?.074*Math.sin(Math.PI*stride):.092*Math.sin(Math.PI*step)
   const foot={footTilt:i?7*Math.sin(Math.PI*stride):-25*drive*(1-step),footYaw:i?10:-24+18*drive,footFlex:0,footBank:0,contact:lift<.002}
   const goal=[i?.21:-.215,i?.135+.17*stride:-.172+.257*step,supportHeight(foot)+lift]
   const [knee,ankle]=twoBone(leg.hip,goal,.435,.420,[i?.18:-.35,1,.08])
   return {...leg,...foot,knee,ankle}
  })
  // Key the elbow and forearm separately. Wrist trails the elbow during
  // rotation, then whips through above the shoulder into pronation.
  const keys=[
   // sample, elbow direction, forearm direction, long axis of the ball
   [0,[-.18,.50,-.86],[.55,.66,.54],[0,.42,.91]],
   [2,[-.30,.44,-.85],[.50,.61,.62],[0,.48,.88]],
   [4,[-.75,-.22,-.62],[.28,.48,.83],[0,.72,.69]],
   [6,[-.71,-.70,-.08],[.27,-.12,.96],[0,.98,.20]],
   [7,[-.88,-.45,.12],[.22,-.53,.82],[0,1,-.08]],
   [8,[-.97,.05,.27],[.24,-.66,.71],[0,1,-.17]],
   [9,[-.76,.54,.37],[.32,-.28,.90],[0,1,.08]],
   [10,[-.46,.79,.40],[.21,.49,.84],[0,1,.32]],
   [11,[-.20,.85,.49],[.16,.74,.65],[0,1,.32]],
   [12,[.02,.97,.22],[.34,.91,.23]],
   [14,[.31,.93,-.19],[.79,.38,-.48]],
   [16,[.36,.83,-.43],[.86,.06,-.51]],
   [19,[.08,.57,-.82],[.56,.22,-.80]],
   [23,[-.22,.15,-.96],[.01,.25,-.97]]
  ]
  const j=keys.findIndex(k=>k[0]>=f),lo=keys[Math.max(0,j-1)],hi=keys[j]
  const vec=i=>norm(lerp(lo[i],hi[i]||lo[i],(f-lo[0])/(hi[0]-lo[0]||1)))
  const arm=p.arms[0],elbow=add(arm.shoulder,mul(vec(1),.315)),hand=add(elbow,mul(vec(2),.275))
  p.arms[0]={...arm,elbow,hand,handIntent:f<15?'throw':'relax',open:f<15}
  if(f<=11){
   const axis=vec(3),center=add(hand,[.073,.048,.027-.084*S((f-4)/3)+.062*S(f-10)])
   if(f<10.999){
    p.contactBall=p.ball={center,axis}
    p.eventGrip=true
    p.ballGrip=f<2.5?'both':'right'
   }else p.releasePoint=center
  }
  const guide=p.arms[1],t=S((f-2)/4),back=S((f-6)/5)
  const target=lerp(lerp([.02,.36,1.29],[.19,.58,1.37],t),[.17,.27,1.11],back)
  const [e,h]=twoBone(guide.shoulder,lerp(target,guide.hand,S((f-14)/9)),.315,.275,[.62,.25,-.81])
  p.arms[1]={...guide,elbow:e,hand:h,handIntent:f<8?'press':'relax'}

 }
 if(kind==='catch'){
  const r=interactionRig45({role,build,event:'catch45',variant:'body',eventStage:u*7,handSide:1});p=r.p||r;p.ball=null;
 }
 if(kind==='hit'){p=R('stance_RB');p.arms=p.arms.map((a,i)=>{let goal=lerp(a.hand,p.loc(i?.26:-.26,.62,.35),Math.sin(Math.PI*u)),[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,[(i?1:-1),-.3,-.3]);return {...a,elbow,hand,open:true}})}
 let bar=null;
 if(kind==='bench'){
  p=transform(R('model_stand'),([x,y,z])=>[x,-z,y],[0,.87,.57]);p.ball=null;
  // The field rig normally straightens the head toward world up.
  // On a flat pad its local up follows the spine instead.
  p.headAxis=norm([0,-1,.13])
  p.head=[0,-.746,.66]
  p.neck=[0,-.58,.622]
  const [sx,sy,sz]=p.arms[0].shoulder
  const lock=sz+.046+Math.sqrt(.588**2-(sx+.34)**2-(sy+.512)**2)
  const travel=S(u),height=.785+(lock-.785)*travel,y=-.325-.175*(1-(1-travel)**1.55);bar={center:[0,y,height],ends:[[-.85,y,height],[.85,y,height]]};
  p.arms=p.arms.map((a,i)=>{const goal=[i?.34:-.34,y-.012,height-.046],pole=[(i?1:-1)*.38,.48,-.69],[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,pole);return {...a,elbow,hand,open:false,handIntent:'wrap',relaxed:false}});
  p.legs=p.legs.map((l,i)=>{const foot={footTilt:0,footYaw:i?12:-12,footFlex:0,footBank:0,contact:true},goal=[i?.305:-.305,.405,supportHeight(foot)],[knee,ankle]=twoBone(l.hip,goal,.435,.420,[(i?1:-1)*.13,.23,.9]);return {...l,...foot,knee,ankle}});
 }
 if(kind!=='throw'&&kind!=='receive')p.ball=null;return {p,bar};
}
