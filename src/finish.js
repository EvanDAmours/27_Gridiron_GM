import {headingOf} from './v26/locomotion.js';
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=sat(x);return x*x*(3-2*x)};
// The tackle frames run upright -> stumble -> crouch -> half down -> flat (stages 0,3,1,4,2). Getting up is the
// same frames backwards, a beat on each, after a moment on the ground: never a pop straight to his feet.
const FALL=[0,3,1,4,2],RISE_STEP=.13;
// how far down he is now (an index into FALL) from the tackle's own frame counter, or the engine's down flag
function groundIndex(e,contact){
 if(contact&&(contact.car===e.key||contact.def===e.key)){const s=contact.stage;return s<4?0:s<7?1:s<11?2:s<14?3:4}
 return e.down>.24?4:e.down>0?2:0;
}
// the get-up: null while he's still down (or once he's up), else the frame to show. hold: seconds flat first.
export function riseFrame(age,from,hold){
 if(from<=0)return age<.18?{stage:0,done:false}:{done:true};
 const u=age-hold;if(u<0)return {stage:FALL[from],done:false};
 const k=Math.floor(u/RISE_STEP),i=from-1-k;
 return i<0?{done:true}:{stage:FALL[i],done:false};
}
export const riseTime=(from,hold)=>from<=0?.18:hold+from*RISE_STEP;
const pairs=[['LT','DL0'],['LG','DL1'],['C','S0'],['RG','DL2'],['RT','DL3'],['RB','LB1'],['TE','LB0']];
export function protection(S,motion){
 if(!['fg','punt'].includes(S.kind)||S.phase!=='live')return;
 const t=S.t,kick=S.ball.flight?.t0??.7;
 for(const [i,[ak,bk]] of pairs.entries()){
  if(S.kind==='punt'&&(i>=5||bk==='S0'))continue;
  const a=S.ents[ak],b=S.ents[bk];if(!a||!b)continue;
  const start=ak==='C'?.21:.08+.022*(i%3),age=t-start;
  const release=t-kick-(S.kind==='punt'?-.16:.15+.04*(i%3));
  if(age<0||release>.38)continue;
  const blend=ease(age/.21)*(1-ease(release/.38));
  const edge=i>=5,push=sat((age-.16)/.55)*(edge?1.12:.45)+.055*Math.sin(age*15+i);
  const x=S.los-.84-push,y=a.y+(b.y-a.y)*.4;
  for(const e of [a,b]){
   const m=motion.get(e.key),att=e===a;
   m.shift=[(x+(att?0:1.39)-e.x)*blend,(y+(att?0:.17*Math.sign(b.y-a.y))-e.y)*blend];
   const cat=edge?'block':release>0?'blockrelease':age<.22?'blockstrike':'blockanchor';
   const stage=cat==='block'?Math.floor(age*9)%4:release>0?Math.min(2,Math.floor(release*9)):age<.22?Math.floor(age*13):Math.floor(age*8+i)%3;
   m.act={cat,stage,heading:att?90:-90};
  }
 }
}
// Use the snap result in field coordinates. The scorekeeper may already
// have flipped possession and advanced the down before the next paint.
export function resetPlan(S){
 const ev=S.result||S.ev||{};
 const start=ev.yard??S.los??S.ball.x??50;
 const spot=ev.type==='inc'?start:start+(ev.yards??0);
 const failedFourth=ev.down===4&&!ev.firstDown&&!ev.td&&ev.type!=='penalty'&&
   (ev.yards??0)<(ev.toGo??((S.firstDown??(start+1))-start));
 const bench=!!(ev.downs||ev.turnover||failedFourth||S.pickSix||
  ['int','safety','punt'].includes(ev.type)||['punt','fg','ko'].includes(S.kind));
 return {bench,line:Math.max(0,Math.min(100,spot))};
}
export function finish(S,motion,teams,opts,contact,dt,flipped){
 const ev=S.result||S.ev,fg=S.kind==='fg';
 const flight=S.ball.flight;
 const tracking=fg&&flight&&S.t>=flight.t0+.48;
 if(S.phase!=='done'&&!(fg&&S.landed)&&!(S.phase==='fall'&&(ev?.td||S.dived)&&!S.tackler)){
  if(tracking){
   for(const [i,e] of Object.values(S.ents).entries()){
    const m=motion.get(e.key);if(m.act)continue;
    const age=S.t-flight.t0-.48;
    const release=e.side==='off'?-1:1;
    const u=ease(age/.62);
    m.shift=[release*.75*u,Math.sin(i*2)*.32*u];
    if(e.key!=='H'||age>.16)m.act={cat:'jog',stage:Math.floor((age*4+i)%4),heading:90};
   }
  }
  return;
 }
 const all=Object.values(S.ents),g=S.g||{},ball=S.ents[S.ball.holder];
 const td=!!(ev?.td||ev?.type==='td'||S.pickSix||S.koTD||ev?.retTD);
 const lead=td?(ball||S.ents.S0):fg?S.ents.K:null;
 const side=flipped?'a':'h',diff=(g.score?.[side]||0)-(g.score?.[flipped?'h':'a']||0);
 const points=S.pat?1:3;
 const kickMotion=fg&&motion.get('K');
 const winner=kickMotion&&(kickMotion.won??=!!(S.flick?.made&&diff>0&&diff<=points&&(g.done||(!g.ot&&g.qtr===4&&g.clock===0))));
 const near=opts.bench?.near,offNear=!near||near===teams.user||(near.ab===teams.user.ab&&!!near.isAway===!!teams.user.isAway);
 const friends=lead&&(td||winner)?all.filter(e=>e.side===lead.side&&e!==lead&&!(e.down>0)).sort((a,b)=>Math.hypot(a.x-lead.x,a.y-lead.y)-Math.hypot(b.x-lead.x,b.y-lead.y)):[];
 const {bench,line}=resetPlan(S);
 // Stable lateral order gives each returning player a separate lane.
 const lanes=new Map();
 for(const side of ['off','def']){
  const row=all.filter(e=>e.side===side).sort((a,b)=>a.y-b.y);
  row.forEach((e,j)=>lanes.set(e,j-(row.length-1)/2));
 }
 for(const [i,e] of all.entries()){
  if(S.dived&&S.phase==="fall"&&e===ball&&!td)continue;
  const m=motion.get(e.key);
  // A diving score (a layout or toe-tap catch in the end zone, a dive over the line): he lands, stays down a beat
  // with the ball, then comes up through the frames, slower than a tackle's get-up, and only then celebrates.
  if(td&&e===ball&&!m.stoodUp&&(S.diveCatch||S.dived)&&!(contact&&(contact.car===e.key||contact.def===e.key))){
   m.diveAge=(m.diveAge||0)+dt;const u=m.diveAge,DOWN=.42,HOLD=.55,STEP=.16;
   if(S.diveCatch&&u<.32)continue; /* (the layout itself first: the catch's own frames) */
   let stage=null;
   if(u<DOWN)stage=S.diveCatch?4:u<.09?0:u<.18?3:u<.29?1:4;
   else if(u<DOWN+HOLD)stage=2;
   else{const k=Math.floor((u-DOWN-HOLD)/STEP),j=3-k;if(j>=0)stage=FALL[j]}
   if(stage!=null){m.diveHeading??=m.heading;m.act={cat:'contact_car_rear',stage,heading:m.diveHeading,contact:true};continue}
   m.stoodUp=true;m.act=null;
  }
  // The engine keeps its tackle pair for the whole dead ball. Release only
  // the player who stood up to signal, leaving the defender untouched.
  if(!m.stoodUp&&(e.down>0||contact&&(contact.car===e.key||contact.def===e.key))){
   if(m.signalling)continue; /* (the first-down signaller gets up in reactions(), then signals) */
   // everyone else in the pile: a moment down, then up through the frames, then back to the huddle
   m.downAge=(m.downAge||0)+dt;m.downFrom??=groundIndex(e,contact);
   const car=contact?.car===e.key||e===ball,f=riseFrame(m.downAge,m.downFrom,.7+.07*(i%4));
   if(!f.done){m.act={cat:car?'contact_car':'contact_def',stage:f.stage,heading:car?(contact?.heading??m.heading):(contact?.approach??m.heading),contact:true};continue}
   m.stoodUp=true;m.act=null;
  }
  const rank=friends.indexOf(e),hero=e===lead&&(winner||td),join=rank>=0&&rank<(winner?8:4);
  const w=m.exit??={age:0,x:m.kickOffset?.[0]??(fg?(e.side==='off'?-.75:.75):0),y:m.kickOffset?.[1]??(fg?Math.sin(i*2)*.32:0),phase:m.phase};
  w.age+=dt;const t=w.age-(hero||fg?0:.035*(i%6));
  if(t<=0)continue;
  const sign=(e.side==='off')===offNear?1:-1;
  const lane=lanes.get(e),dir=e.side==='off'?-1:1;
  // Bench targets stay inside each club's actual team area. Otherwise
  // re-form on opposite sides of the new spot, even after a sack.
  const depth=e.key==='QB'?4:e.key==='RB'?5.5:/^LB/.test(e.key)?3:/^S/.test(e.key)?5:1.1;
  let tx=bench?Math.max(34,Math.min(66,e.x))+lane*.7:line+dir*depth,ty=bench?sign*26:lane*2.45;
  // Leave room for the first-down or pass-breakup gesture, then release.
  const reacting=!bench&&!td&&((ev?.type==='inc'&&S.breakup?.key===e.key)||(ev?.firstDown&&e===ball));
  if(reacting&&(m.gestureAge??0)<(m.gestureEnd??.86))continue;
  if(!bench&&e===ball&&!td&&!fg){tx=line;ty=Math.max(-4,Math.min(4,e.y))}
  if(join||hero){
   const a=rank*2.4,rad=rank<3?2.2:3.8;
   tx=lead.x+(hero?0:Math.cos(a)*rad);ty=lead.y+(hero?0:Math.sin(a)*rad);
  }
  tx=Math.max(-8,Math.min(108,tx));ty=Math.max(-26,Math.min(26,ty));
  const dx=tx-e.x-w.x,dy=ty-e.y-w.y,d=Math.hypot(dx,dy);
  const leavingQB=bench&&e.key==='QB'&&(ev?.type==='int'||ev?.k==='int');
  const speed=(leavingQB?1.88:join?6.3:fg?4.7:bench?2.55:3.15)*(.8+.05*(i%5))*ease((t+(fg?.22:0))/.27)*Math.min(1,d/.65);
  const step=hero?0:Math.min(d,speed*dt);
  if(d>.001){w.x+=dx*step/d;w.y+=dy*step/d}
  w.phase=(w.phase+step*(leavingQB?.59:bench?.46:.39))%1;
  m.shift=[w.x,w.y];m.speed=step/dt;
  if(hero||join&&d<.35){
   const beat=(t*(m.sig?.tempo||1)+i*.09)%1.15;
   m.lift=(winner?.56:.32)*(m.sig?.energy??1)*Math.sin(Math.PI*sat((beat-.13)/.48));
   const cat=hero&&td?'celebrate1':'cheer';
   const fresh=cat==='bow'||cat==='flex';
   if(fresh)m.lift=0;
   m.act={cat,stage:fresh?Math.min(4,Math.floor((t*(m.sig?.tempo||1))%1.15*5)):Math.min(3,Math.floor(beat*6)),heading:hero?0:headingOf(lead.x-e.x-w.x,lead.y-e.y-w.y),party:true,scorer:hero&&td,elapsed:t};
  }else{
   const carrying=e===ball&&!S.kind&&['X','Z','TE','SLOT','RB','QB'].includes(e.key);
   const moving=m.speed>.15;
   m.act={cat:moving?(carrying?'carry':'jog'):'idle',stage:moving?Math.floor(w.phase*(carrying?6:4)):0,heading:moving?headingOf(dx,dy):-90*dir};
  }
 }
}

// Resolve only earned results. Preserve the airborne catch, breakup and tackle first.
export function reactions(S,motion,states,contact,dt){
 if(S.kind||S.phase!=='done')return;
 const ev=S.result||S.ev;
 if(ev?.firstDown&&S.ball.holder){
  const leader=S.ents[S.ball.holder];
  for(const e of Object.values(S.ents)){const m=motion.get(e.key);if(!m||e===leader||e.side!==leader?.side||e.down>0||m.act&&!['idle','ready'].includes(m.act.cat)||m.speed>.35||Math.hypot(e.x-leader.x,e.y-leader.y)>6)continue;
   const age=m.postAge||0;if(age>.18&&age<.48)m.act={cat:'signal',stage:Math.min(2,Math.floor((age-.18)*8)),heading:headingOf(leader.x-e.x,leader.y-e.y),event:true};
  }
 }
 if(!ev||ev.td||resetPlan(S).bench||ev.turnover||ev.type==='penalty'||S.pickSix)return;
 const key=ev.type==='inc'?S.breakup?.key:ev.firstDown?S.ball.holder:null;
 const m=motion.get(key),role=states.get(key)?.role;
 if(!m)return;
 const belt=ev.type==='inc'&&role==='DB',point=ev.firstDown&&['WR','TE','RB','QB'].includes(role)&&S.ents[key]?.side==='off';
 if(!belt&&!point){m.gestureAge=1;return}
 const tackled=point&&contact?.car===key,from=tackled?groundIndex(S.ents[key],contact):0;
 // a tackled man gets up first (a moment on the ground, then the frames backwards), then signals
 const rise=tackled?riseTime(from,from>=3?.55:.12):0;
 m.signalling=point;m.gestureEnd=rise+.025+.86;
 m.gestureAge=(m.gestureAge||0)+dt;
 const age=m.gestureAge-.025;
 if(age<0)return;
 if(m.gestureAge>=m.gestureEnd){
  // finish() runs before this timer. Bridge the expiry tick, including
  // the stagger before this player's first step back to the line.
  if(m.stoodUp&&!m.act)m.act=m.lastSignal;
  return;
 }
 m.shift=[0,0];m.speed=0;
 if(tackled&&age<rise){
  const f=riseFrame(age,from,from>=3?.55:.12);
  if(!f.done){m.act={cat:'contact_car',stage:f.stage,heading:contact.heading,contact:true};return}
 }
 if(point)m.stoodUp=true;
 const t=age-rise;
 m.act={cat:belt?'belt':'signal',heading:belt?0:60,stage:Math.min(7,Math.floor(t*10*(m.sig?.tempo||1))),event:true};
 if(point){m.act.elapsed=t;m.lastSignal=m.act}
}
