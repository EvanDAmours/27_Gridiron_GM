import {trailRead,readStage,readTime,pickStage,secureTime} from '../trail.js';
import {receptionPlan,catchFacing,receptionGeometry,breakupGeometry,catchDurations,breakupDurations} from '../interaction45.js';
import {catchFrame,lengths,nearby,contestOffset} from '../reception.js';
// State keyed by exact native event, not by generic receiver state.
// This module never mutates S, ball, route assignments or randomness.
import {headingOf,wrapAngle} from './locomotion.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const receiverRoles=new Set(['RB','WR','TE','LB','DB']);
const stage=(age,duration,n=4)=>Math.min(n-1,Math.max(0,Math.floor(age/duration*n)));
export class PlayChoreography {
 constructor(){this.reset()}
 reset(){this.approach=null;this.trail=null;this.duel=null;this.flight=null;this.events=new Map();this.seen=new Set();this.clock=0;this.lastHolder=null;this.lastPhase=null;this.catchEvents=0;this.tdEvents=0;this.breakups=0;this.dives=0;this.picks=0;}
 add(key,stamp,cat,heading,duration,kind){if(!key||this.seen.has(stamp))return;this.seen.add(stamp);const prior=this.events.get(key);this.events.set(key,{cat,heading,duration,at:this.clock,kind,prior:kind==='td'&&['catch','pick'].includes(prior?.kind)?prior:null});}
 update(S,dt,motions){
  this.clock+=dt;const p=S.ball.flight,holder=S.ball.holder,e=S.ents[holder],prev=this.flight,over=['fall','done','tackle'].includes(S.phase);
  const heading=(key,aim)=>{const e=S.ents[key],m=motions.get(key);return aim&&e&&dist(e,aim)>.12?headingOf(aim.x-e.x,aim.y-e.y):m?.heading??90};
  const tracking=this.trail;
  this.trail=trailRead(S,tracking);
  const interception=S.pickAt!=null&&e?.side==='def';
  if(e&&S.phase!=='presnap'&&(interception||S.catchAt!=null&&e.side==='off')){
   const kind=interception?'pick':'catch',stamp=kind+':'+(interception?S.pickAt:S.catchAt);
   if(!this.seen.has(stamp)){
    if(interception)this.picks++;else this.catchEvents++;
    const other=S.ents[interception?prev?.target:S.pick?.defKey];
    const contested=interception||S.catchKind==='contested';
    const dive=!interception&&S.catchKind==='dive';
    const tight=contested&&nearby(S,e,other);
    let cat='gather',h=heading(e.key,prev?.from);
    if(interception&&tracking?.key===e.key&&tracking.t0===prev?.t0&&tracking.target===prev.target){
     cat='trailpick';h=tracking.heading;
    }else if(dive){cat='layout';this.dives++;h=heading(e.key,prev?.to)}
    else if(tight){
     cat='highpoint';
     h=other.x===e.x?(interception?-90:90):Math.sign(other.x-e.x)*90;
     this.duel={winner:e.key,other:other.key,heading:h,at:this.clock};
    }else if(!interception&&S.shoulderCatch){
     cat='gather';h=-90;
    }else if(interception||contested&&!prev?.bullet){
     cat=prev?.bullet?'layout':'pluck';h=heading(e.key,prev?.to);
    }
    this.add(e.key,stamp,cat,h,cat==='trailpick'?secureTime:lengths[cat]??(cat==='layout'?.56:.42),kind);
    const geom=S.catchGeometry||receptionGeometry(S,e,prev);
    if(geom&&!interception&&!dive){const clip=this.events.get(e.key);Object.assign(clip,{cat:'catch45',geometry:geom,duration:catchDurations[geom.kind]});}
    const motion=motions.get(e.key);
    if(geom&&!interception&&!dive){
     const plan=this.approach?.key===e.key&&this.approach.t0===prev?.t0?this.approach.plan:receptionPlan(geom,motion?.heading??90);
     this.events.get(e.key).plan=plan;
    }
    this.events.get(e.key).exit=motion?.speed>.6?motion.heading:(interception?-90:90);
   }
  }
  if(S.breakup?.key){const b=S.breakup,stamp='breakup:'+b.at;if(!this.seen.has(stamp)){
   this.breakups++;this.add(b.key,stamp,'break45',heading(b.key,prev?.to||S.ball),.42,'breakup');
   const geom=breakupGeometry(S,S.ents[b.key],prev);Object.assign(this.events.get(b.key),{geometry:geom,duration:breakupDurations[geom.kind]});
  }}
  // Native missed dive marks the receiver down while ball goes incomplete.
  // Do not synthesize a missed dive simply for any dropped pass.
  if(prev&&!p&&!holder&&over&&prev.target&&S.ents[prev.target]?.down>.30){
   const t=S.ents[prev.target],stamp='miss:'+prev.t0;if(!this.seen.has(stamp)){this.dives++;this.add(t.key,stamp,'divemiss',heading(t.key,prev.to),.5,'miss')}
  }
  if(over&&e&&(S.result?.td||S.result?.type==='td'||S.pickSix)&&!S.tackler){
   const stamp='td:'+e.key;if(!this.seen.has(stamp)){this.tdEvents++;const hash=String(e.p?.id||e.key).split('').reduce((a,c)=>a+c.charCodeAt(0),0)+Math.round(S.t*20);this.add(e.key,stamp,'celebrate'+(1+hash%3),0,1.0,'td')}
  }
  if(p&&!p.kick)this.flight={...p,to:{...p.to},from:{...p.from}};
  else if(!p)this.flight=null;
  // Leave the gait phase at the exact stride used by the last secure
  // frame. Ordinary carry continues from that planted-foot sequence.
  const clip=this.events.get(holder),m=motions.get(holder);
  if(m&&clip&&['pick','catch'].includes(clip.kind)){
   const age=this.clock-clip.at;
   if(age<clip.duration&&age>=clip.duration-.07){
    m.phase=clip.cat==='catch45'?14/24:clip.cat==='gather'?.015:.18;
    if(clip.cat==='catch45'){if(m.feet45)m.feet45.phase=m.phase;if(m.feet)m.feet.phase=m.phase}
   }
  }
  this.lastHolder=holder;this.lastPhase=S.phase;
 }
 spaceContest(S,motions,man){
  const q=this.duel;if(!q||S.ball.holder!==q.winner)return;
  const a=S.ents[q.winner],b=S.ents[q.other],age=this.clock-q.at;
  if(!a||!b||age>=lengths.challenge)return;
  const m=motions.get(q.other);
  if(m)m.shift=contestOffset(a,b,q.heading,age,man);
 }
 highlight(S,e,r){
  if(this.trail?.key===e.key&&r.role==='DB'&&S.ball.flight&&S.ball.holder==null){
   const f=S.ball.flight,eta=f.t0+f.T-S.t;
   if(eta<=readTime)return {cat:'trailread',stage:readStage(eta),heading:this.trail.heading,event:true};
  }
  const q=this.duel;
  if(q&&q.other===e.key&&S.ball.holder===q.winner&&['WR','TE','RB','DB'].includes(r.role)){
   const t=this.clock-q.at;
   if(t<lengths.challenge)return {cat:'challenge',stage:catchFrame('challenge',t),heading:-q.heading,event:true};
  }
  if(S.ball.holder!==e.key||!['WR','RB','TE','DB'].includes(r.role))return null;
  const ev=this.events.get(e.key),clip=ev?.kind==='td'?ev.prior:ev;
  if(clip?.cat==='trailpick'&&r.role==='DB'){
   const t=this.clock-clip.at;
   if(t<((S.tackler?.key||S.phase==='tackle') ? .19 : secureTime))return {cat:'trailpick',stage:pickStage(t),heading:clip.heading,event:true};
   return null;
  }
  if(clip?.cat==='catch45'){
   const age=this.clock-clip.at,plan=clip.plan;
   if(plan&&age>=clip.duration*.32&&age<clip.duration){
    const dir=S.cDir;
    const target=dir?headingOf(dir.x,dir.y):90;
    if(dir&&Math.abs(wrapAngle(target-plan.exit))>32)plan.exit=Math.round(target/30)*30;
   }
   if(age<clip.duration&&!(e.down>0)&&!S.tackler&&S.phase!=='tackle')return {cat:'catch45',variant:clip.geometry.kind,handSide:clip.geometry.away,stage:stage(age,clip.duration,8),plan,heading:plan?catchFacing({source:plan.heading+plan.look},plan.heading,age/clip.duration,false,plan.exit):clip.exit,event:true,fallback:clip.geometry.kind==='jump'||clip.geometry.kind==='high'?'highpoint':'gather'};
   return null;
  }
  if(!clip||!['layout' ,'pluck','highpoint','gather'].includes(clip.cat))return null;
  const age=this.clock-clip.at;
  if(age>=clip.duration)return null;
  if((S.phase==='tackle'||S.tackler&&S.phase==='fall')&&age>(clip.cat==='gather'?.17:.31))return null;
  const turn=clip.cat==='gather'?(S.shoulderCatch?.25:.196):clip.cat==='highpoint'?.355:Infinity;
  if(age>=turn&&Math.sign(clip.heading)!==Math.sign(clip.exit)){
   if(age<turn+.06)return {cat:'catchrun',stage:2,heading:0,event:true};
   return {cat:'carry',stage:1,heading:clip.exit,event:true};
  }
  return {cat:clip.cat,stage:lengths[clip.cat]?catchFrame(clip.cat,age):stage(age,clip.duration,6),heading:clip.heading<0?-90:90,event:true};
 }
 action(S,e,r,m){
  if(!receiverRoles.has(r.role)&&r.role!=='QB')return null;
  const item=this.events.get(e.key),holder=S.ball.holder===e.key;
  if(item){
   const active=this.highlight(S,e,r);if(active)return active;
   const age=this.clock-item.at;
   if(['LB','QB'].includes(r.role)&&['pick','catch'].includes(item.kind))return age<.27?{cat:'catchrun',stage:stage(age,.27,3),heading:item.heading,event:true}:{cat:'carry',stage:Math.floor(m.phase*6),heading:m.heading,event:true};
   if(item.kind==='td'&&holder){
    if(age<.14&&item.prior)return {cat:'catchrun',stage:Math.min(2,stage(age,.14,3)),heading:m.heading,event:true};
    if(age<.14&&m.speed>.35)return {cat:'carry',stage:Math.floor(m.phase*6),heading:m.heading};
    return {cat:item.cat,stage:stage(Math.max(0,age-.14),item.duration),heading:0,event:true}
   }
   if(item.kind==='miss')return {cat:item.cat,stage:stage(age,item.duration),heading:item.heading,event:true};
   if(item.kind==='breakup'&&age<item.duration&&!(e.down>0))return {cat:item.cat,variant:item.geometry?.kind||'swat',handSide:item.geometry?.away||1,stage:stage(age,item.duration,8),heading:item.heading,event:true,fallback:'breakup'};
   if((item.kind==='catch'||item.kind==='pick')&&holder&&age<item.duration){
    // After the reach, the body tracks its actual displacement. The last
    // stride frame and standard carry share the same gait phase.
    if(item.cat==='catch45')return null;
    const cat=item.cat,k=cat==='jumpsecure'?1+stage(age,item.duration,3):stage(age,item.duration,cat==='divecatch'?5:4);
    if(cat==='catchrun'&&k===3||cat==='jumpsecure'&&k===3||cat==='divecatch'&&k===4)return {cat:'carry',stage:cat==='divecatch'?0:5,heading:m.heading,event:true};
    return {cat,stage:k,heading:k>=2&&m.speed>.5?m.heading:item.heading,event:true};
   }
   if((item.kind==='catch'||item.kind==='pick')&&holder&&m.speed>.35){return {cat:'carry',stage:Math.min(5,Math.floor(m.phase*6)),heading:m.heading}}
  }
  const f=S.ball.flight;if(!f||f.kick||e.down>0||!receiverRoles.has(r.role))return null;
  const eta=f.t0+f.T-S.t;
  if(eta<-.04||eta>.29||dist(e,f.to)>3.3)return null;
  const explicit=e.leapAt!=null&&S.t-e.leapAt<.36,eligible=e.key===f.target||e.side==='def'&&explicit;
  if(!eligible)return null;
  if(e.key===f.target&&['WR','RB','TE'].includes(r.role)&&eta<=.28){
   const g=receptionGeometry(S,e,f);
   if(this.approach?.key!==e.key||this.approach.t0!==f.t0)this.approach={key:e.key,t0:f.t0,plan:receptionPlan(g,m.heading)};
   const plan=this.approach.plan,u=clamp((.28-eta)/.28,0,1);
   return {plan,cat:'approach45',variant:g.kind,handSide:g.away,heading:plan?catchFacing({source:plan.heading+plan.look},plan.heading,u,true):m.heading,stage:Math.min(3,Math.floor(u*4)),event:true,fallback:'present'};
  }
  if(!f.bullet||explicit){
   return {cat:'jumpcatch',stage:clamp(Math.floor((.29-eta)/.105),0,2),heading:dist(e,f.to)>.5?headingOf(f.to.x-e.x,f.to.y-e.y):m.heading,event:true};
  }
  // Maintain the active stride on bullet approaches until the actual catch.
  return null;
 }
}
