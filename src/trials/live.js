// When the V48A-V53 presentation actions play in a live game (the motion itself is src/trials/poses.js, drawn by the
// background workers through motionCache45). Nothing here changes the simulation: it watches the play and says which
// player shows which action, from when, for how long. The simulation's positions, outcomes and phases stay
// authoritative; contact, catches, the pass rush and the carrier's own skill moves always come first.
import {catalog} from './catalog.js';
import {CONCEPTS} from '../arcade/play.js';

// frames baked per action: slow idles need fewer, the quarterback's planted steps more
export const TRIAL_COUNT={'48A':10,'48B':8,'49':8,'50':8,'52':12,'53':8}; /* (the game's own rows are 8 to 12 frames: the same pixel-art step rate, and a row bakes in a second on a phone) */
const DUR={};
for(const [g,[, ,list]] of Object.entries(catalog))for(const [k,,roles,d] of list)DUR[g+':'+k]={d,roles:roles.split(' ')};
export const trialDuration=(g,k)=>DUR[g+':'+k]?.d??1.2;
export const trialRole=(g,k,i)=>DUR[g+':'+k]?.roles[i];

const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)/4294967296};
const hyp=(x,y)=>Math.hypot(x,y);
const LINE=['LT','LG','C','RG','RT'];
const WAIT={'48A':2.5,'52':.5,'49':.45,'50':.2,'53':.15},WAIT_FOR={'49:stalk':1.1,'49:lead':.7,'49:double':.6};
// the receiver's release against the man over him: a jam when he's pressed, else one of four, fixed per play
function releasePick(k,play,e,d){const gap=hyp(d.x-e.x,d.y-e.y);if(gap>3.2)return null;return gap<1.6?'jam':['split','hesitate','swipe','dip'][Math.floor(hash(k+':'+play)*4)]}

export class TrialDirector{
 constructor(){this.reset()}
 reset(){this.started??={};this.dropped??={};this.unseen??={};this.why??={};this.plans=new Map();this.active=new Map();this.done=new Set();this.clock=0;this.phase=null;this.play=0;this.seen=new WeakSet();this.turn=new Map();this.hold=new Map()}
 // what this player shows now: {group,name,i,role,u,heading} or null
 get(key){const a=this.active.get(key);if(!a)return null;const u=(this.clock-a.t0)/a.dur;if(u<0)return null;if(u>=a.cut){this.active.delete(key);if(!a.shown){const n=a.group+':'+a.name;this.unseen[n]=(this.unseen[n]||0)+1}return null}return {...a,u:Math.min(.999,u)}}
 start(key,group,name,i,{heading=null,cut=1,delay=0,once=true,speed=1}={}){
  const id=key+':'+group+':'+name;if(once&&this.done.has(id))return false;
  const cur=this.active.get(key);if(cur&&this.clock-cur.t0<cur.dur*cur.cut)return false;
  this.done.add(id);const role=trialRole(group,name,i);this.started[group+':'+name]=(this.started[group+':'+name]||0)+1;
  this.active.set(key,{group,name,i,role,t0:this.clock+delay,dur:trialDuration(group,name)/speed,cut,heading});return true;
 }
 stop(key){this.active.delete(key)}
 // its frames aren't baked yet: hold it at its first frame a moment (long for a pre-snap cue, a blink for a move
 // that answers the play), then let it go rather than show it late
 shown(key){const a=this.active.get(key);if(a)a.shown=true}
 wait(key,baked=-1){const a=this.active.get(key);if(!a)return;a.baked=baked;a.req??=a.t0;if(this.clock-a.req<(WAIT_FOR[a.group+':'+a.name]??WAIT[a.group]??.2))a.t0=this.clock;else{this.active.delete(key);a.shown=true;this.dropped[a.group+':'+a.name]=(this.dropped[a.group+':'+a.name]||0)+1;const w=a.baked<0?'none':a.baked<.5?'low':'high';this.why[w]=(this.why[w]||0)+1}}
 // the actions a player is likely to need this snap, so their frames are drawn before the ball is snapped
 plan(key){return this.plans.get(key)||null}
 update(S,dt,motion){
  if(!S||S.kind)return;
  if(!this.seen.has(S)){this.seen.add(S);this.cueList=null;this.active.clear();this.plans.clear();this.done.clear();this.turn.clear();this.hold.clear();this.play++}
  this.clock+=dt;const E=S.ents;
  if(S.phase!==this.phase){
   // the snap cancels every pre-snap cue at once; a new phase never inherits a reaction from the last one
   if(this.phase==='presnap'||S.phase==='presnap')this.active.clear();
   if(this.phase==='presnap'&&S.phase==='live'){this.plans.clear();this.planSnap(S,E)}
   this.phase=S.phase;this.phaseAt=this.clock;
  }
  const since=this.clock-this.phaseAt;
  if(S.phase==='presnap'){this.presnap(S,E,since);if(!this.plans.size)this.planSnap(S,E)}
  else if(S.phase==='live'||S.phase==='carry')this.live(S,E,dt);
  else if(S.phase==='done'||S.phase==='tackle'||S.phase==='fall')this.after(S,E,motion,since);
 }
 planSnap(S,E){
  const add=(k,g,n,i,pr=7)=>{if(!E[k])return;const l=this.plans.get(k)||[];if(!l.some(q=>q[0]===g&&q[1]===n&&q[2]===i))l.push([g,n,i,pr]);this.plans.set(k,l)};
  const isPass=S.call?.startsWith('pass');
  if(S.phase==='presnap')for(const [k,name,i] of (this.cueList??=this.cues(S,E)))add(k,'48A',name,i,9);
  if(isPass)for(const n of ['scan','climb','protect','shuffle'])add('QB','52',n,0);
  for(const k of new Set(['RB',S.careerKey,S.userRoute].filter(Boolean)))for(const n of ['lower','lean','jumpcut'])add(k,'53',n,0);
  if(isPass)for(const k of ['X','Z','SLOT']){const d=S.cover?.[k];if(E[k]&&E[d]&&k!==S.userRoute){const n=releasePick(k,this.play,E[k],E[d]);if(n){add(k,'50',n,0);add(d,'50',n,1)}}}
  const R=CONCEPTS[S.concept]?.run,side=S.runSide||1,lane=R?side*R.lane:0;
  for(const k of LINE)if(E[k]?.pull||R?.pull&&k===(side>0?'LG':'RG'))add(k,'49','pull',0);
  if(!isPass&&Math.abs(lane)>10){const o=lane<0?'LT':'RT',d=lane<0?'DL0':'DL3';if(E[o]&&E[d]){add(o,'49','reach',0);add(d,'49','reach',1)}}
  if(!isPass){
   for(const k of ['X','Z']){const d=E[k]?.assign||S.cover?.[k]||(k==='X'?'CB0':'CB1');if(E[k]&&E[d]){add(k,'49','stalk',0,8);add(d,'49','stalk',1,8)}}
   if(E.TE)add('TE','49','lead',0);
   // (from the pile speeds the snap just drew: the strongest push climbs to the linebacker first, the weakest
   // gives up the shed; only the likeliest of each, so the painters aren't drawing what won't happen)
   const vs=Object.entries(S.olVs||{}).filter(([d,o])=>E[d]&&E[o]).map(([d,o])=>[d,o,S.drive?.[d]||0]).sort((a,b)=>b[2]-a[2]);
   const top=vs.find(q=>q[2]>0),low=vs[vs.length-1];
   for(const [d,o,dr] of vs)if(dr>1.1){add(o,'49','pancake',0,8);add(d,'49','pancake',1,8)}
   if(top){add(top[1],'49','double',2,7);add(top[0],'49','double',1,6)}
   if(low&&low[2]<.3){add(low[1],'49','shed',0,low[2]<-.2?8:6);add(low[0],'49','shed',1,low[2]<-.2?8:6)}
  }else for(const k of ['X','Z','SLOT']){const d=S.cover?.[k];if(E[d]&&!S.zone?.[d])add(d,'50','hips',1)}
 }
 // V48A: the pre-snap cues, decided once per play (staggered per player, each once) and started while he's set
 cues(S,E){
  const p=this.play,r=k=>hash(k+':'+p),out=[],lb=E.LB0||E.LB1,lb2=E.LB1&&E.LB1!==lb?E.LB1:null;
  if(E.QB&&lb&&r('mike')<.75)out.push(['QB','mike',0,.15],[lb.key,'mike',1,.15]);
  if(E.C&&E.LG&&r('change')<.4)out.push(['C','change',0,.9],['LG','change',1,.9]);
  for(const k of ['X','Z','SLOT'])if(E[k]){const d=.35+r(k)*1.1;if(r(k+'c')<.35)out.push([k,'check',0,d]);else if(r(k+'b')<.6)out.push([k,'bounce',0,d])}
  for(const k of ['CB0','CB1','CB2'])if(E[k]){const d=.25+r(k)*1.2;if(r(k+'g')<.4)out.push([k,'gloves',0,d]);else if(r(k+'b')<.6)out.push([k,'bounce',1,d])}
  if(lb2&&E.S0&&r('direct')<.5)out.push([lb2.key,'direct',0,.6],['S0','direct',1,.6]);
  return out;
 }
 presnap(S,E,since){
  this.cueList??=this.cues(S,E);
  for(const [k,name,i,at] of this.cueList)if(since>at)this.start(k,'48A',name,i);
 }
 live(S,E,dt){
  const isPass=S.call?.startsWith('pass'),holder=E[S.ball.holder],qb=E.QB;
  // V52: the quarterback in the pocket, until the ball is out or he's off on a scramble
  if(qb&&holder===qb&&S.phase==='live'&&!S.scrambled&&isPass&&!(qb.down>0)&&!S.wrap){
   let near=99;for(const d of Object.values(E))if(d.side==='def'&&!(d.down>0)&&!(d.heldUntil>S.t)&&(d.mode==='free'||d.mode==='blitz'))near=Math.min(near,hyp(d.x-qb.x,d.y-qb.y));
   const sp=hyp(qb.vx,qb.vy);
   if(near<1.9)this.start('QB','52','protect',0,{cut:.8});
   else if(qb.mode==='set'&&sp>.8){const up=qb.vx>Math.abs(qb.vy)*.6;this.start('QB','52',up?'climb':'shuffle',0,{once:false})}
   else if(qb.mode==='set'&&sp<.4&&!this.hold.get('QBset'))this.hold.set('QBset',this.clock);
   if(qb.mode==='set'&&sp<.4&&this.clock-(this.hold.get('QBset')??this.clock)>.3)this.start('QB','52','scan',0);
  }else if(this.active.get('QB')?.group==='52')this.stop('QB');
  // V49: run blocking, from the simulation's own assignments and wins
  if(!isPass&&S.t<3.2){
   for(const k of LINE){const o=E[k];if(!o)continue;
    if(o.pull&&S.t<1.6)this.start(k,'49','pull',0,{cut:.85});
    const mine=Object.keys(S.olVs||{}).find(d=>(S.olVs||{})[d]===k),dl=mine&&E[mine];
    const dr=S.drive?.[mine]||0;
    if(o.climbed&&dl){this.start(k,'49','double',2,{cut:.9});this.start(dl.key,'49','double',1,{cut:.6});const lb=E[o.assign];if(lb&&/^LB/.test(lb.key))this.start(lb.key,'49','double',3,{cut:.8})}
    else if(dl&&dr>1.1&&S.t>.9)this.start(k,'49','pancake',0)&&this.start(dl.key,'49','pancake',1);
    else if(dl&&dl.mode==='free'&&!(dl.heldUntil>S.t)&&hyp(dl.x-o.x,dl.y-o.y)<2.4)this.start(dl.key,'49','shed',1)&&this.start(k,'49','shed',0);
    else if(dl&&(k==='LT'||k==='RT')&&Math.abs(S.lane||0)>10&&Math.sign(S.lane)===Math.sign(o.y)&&S.t<1)this.start(k,'49','reach',0)&&this.start(dl.key,'49','reach',1);
   }
   for(const k of ['X','Z','SLOT']){const e=E[k];if(!e||e.mode!=='block')continue;const d=E[e.blocking||e.assign];if(d&&hyp(d.x-e.x,d.y-e.y)<2.4)this.start(k,'49','stalk',0)&&this.start(d.key,'49','stalk',1)}
   const te=E.TE;if(te&&te.assign&&te.mode==='block'&&S.t<1.5)this.start('TE','49','lead',0,{cut:.8});
  }
  // V50: the release off the line against the man over him, for the first strides only (then the live stride)
  if(isPass&&S.phase==='live'&&S.t<.35){
   for(const k of ['X','Z','SLOT']){const e=E[k],d=E[S.cover?.[k]];if(!e||!d||k===S.userRoute)continue;const gap=hyp(d.x-e.x,d.y-e.y);if(gap>3.2)continue;
    const pick=releasePick(k,this.play,e,d);if(!pick)continue;
    this.start(k,'50',pick,0,{cut:.55})&&this.start(d.key,'50',pick,1,{cut:.55});
   }
  }
  if(isPass&&S.phase==='live'&&!S.ball.flight)for(const k of ['X','Z','SLOT']){const e=E[k],d=E[S.cover?.[k]];if(!e||!d||S.zone?.[d.key])continue;if(e.x>d.x+.3&&e.x-S.los>4&&e.x-S.los<14)this.start(d.key,'50','hips',1,{cut:.6})}
  // V53: the carrier's committed moves (his own juke, spin and truck keep their own frames; a stiff arm that wins
  // is drawn with this set's arm extension, the tackler taking it)
  if(holder&&S.phase==='carry'&&holder.side==='off'&&(holder.key!=='QB'||S.scrambled)){
   const k=holder.key,sp=hyp(holder.vx,holder.vy),h=Math.atan2(holder.vy,holder.vx)*180/Math.PI,prev=this.turn.get(k);
   if(S.move?.kind==='stiff'&&S.move.key===k&&S.t-S.move.at<.12&&this.stiffAt!==S.move.at){this.stiffAt=S.move.at;this.start(k,'53','arm',0,{once:false,cut:.9});if(E[S.move.defender])this.start(S.move.defender,'53','arm',1,{once:false,cut:.75})}
   const recent=(S.move&&S.t-S.move.at<.7)||(S.skillMove&&S.t-S.skillMove.at<.7)||S.wrap;
   const dir=Math.sign(holder.vx)||1;let threat=null,td=99,left=99,right=99;
   for(const d of Object.values(E))if(d.side==='def'&&!(d.down>0)){const dx=d.x-holder.x,dy=d.y-holder.y,dd=hyp(dx,dy);if(dd<td&&dx*dir>0){td=dd;threat=d}if(dd<1.9&&dx*dir>-.4){const s=holder.vx*dy-holder.vy*dx;if(s>0)left=Math.min(left,dd);else right=Math.min(right,dd)}}
   if(prev&&!recent){
    const dh=((h-prev.h+540)%360)-180,dsp=sp-prev.sp;
    if(sp>3&&Math.abs(dh)>38&&this.clock-prev.t<.2){const out=Math.sign(holder.vy)===Math.sign(holder.y)&&Math.abs(holder.y)>8;this.start(k,'53',out&&Math.abs(dh)<70?'switch':Math.abs(dh)>65?'jumpcut':'lean',0,{once:false,cut:.75})}
    else if(prev.sp>5&&sp<3.6&&this.clock-prev.t<.35)this.start(k,'53',threat&&td<3.5?'dead':'stutter',0,{once:false,cut:.8});
   }
   if(!prev||this.clock-prev.t>.12)this.turn.set(k,{h,sp,t:this.clock});
   if(!recent){
    if(left<1.9&&right<1.9&&sp>2)this.start(k,'53','skinny',0,{cut:.8});
    else if(threat&&td<2.2&&sp>2.5)this.start(k,'53','lower',0,{cut:.7});
    if(holder.x>97.2&&holder.x<100&&holder.vx>1.5&&Math.abs(holder.y)>17&&td<3.5)this.start(k,'53','pylon',0,{cut:.8});
   }
  }
 }
 // V48A after the whistle: only for a man standing still (never holding up the walk back, a get-up or a
 // celebration), each at most once a play, a beat after the ball is dead
 after(S,E,motion,since){
  const ev=S.result||S.ev,g=S.g||{};if(!ev||since<.2)return;
  const still=k=>{const m=motion?.get(k);return !!m&&!(m.speed>.35)&&!m.act?.party&&!m.act?.contact&&!(E[k]?.down>0)};
  const p=this.play,r=k=>hash(k+':'+p);
  const byId=id=>id==null?null:Object.values(E).find(e=>e.p?.id===id);
  const tgt=E[S.callout?.key]?.side==='off'?E[S.callout.key]:byId(S.pick?.target);
  const nearest=(x,y,test)=>{let best=null,bd=99;for(const e of Object.values(E))if(test(e)){const q=hyp(e.x-x,e.y-y);if(q<bd){bd=q;best=e}}return [best,bd]};
  if(ev.type==='inc'&&!ev.td){
   // the nearest defensive back waves it off (the man who broke it up has his own reaction)
   if(tgt){const [db,dd]=nearest(tgt.x,tgt.y,e=>e.side==='def'&&/^(CB|S)/.test(e.key)&&e.key!==S.breakup?.key);if(db&&dd<7&&still(db.key))this.start(db.key,'48A','incomplete',0)}
   // a drop: the quarterback's frustration, and now and then words between the receiver and his man
   if((ev.drop||S.pick?.drop)&&still('QB'))this.start('QB','48A','drop',0,{delay:.15});
   if(tgt&&/^(X|Z|SLOT)$/.test(tgt.key)&&S.breakup&&r('words')<.45){const d=E[S.breakup.key];if(d&&hyp(d.x-tgt.x,d.y-tgt.y)<2.6&&still(tgt.key)&&still(d.key)){this.start(tgt.key,'48A','words',0,{delay:.3});this.start(d.key,'48A','words',1,{delay:.3})}}
  }
  // a long run: the back sucks wind; a big catch: the nearest receiver comes over to him
  if(!ev.td&&ev.type!=='inc'&&(ev.yards||0)>=10&&S.ball.holder==='RB'&&since>.7&&still('RB'))this.start('RB','48A','tired',0);
  if(!ev.td&&ev.type!=='inc'&&(ev.yards||0)>=18&&tgt&&/^(X|Z|SLOT)$/.test(tgt.key)&&S.ball.holder===tgt.key){const [mate,md]=nearest(tgt.x,tgt.y,e=>e!==tgt&&/^(X|Z|SLOT)$/.test(e.key));if(mate&&md<2.6&&still(tgt.key)&&still(mate.key)){this.start(tgt.key,'48A','bump',0);this.start(mate.key,'48A','bump',1)}}
  // late in a half, a receiver away from the ball checks the clock on the scoreboard
  if((g.qtr===2||g.qtr===4)&&g.clock!=null&&g.clock<150&&since>.4){for(const k of ['X','Z','SLOT'])if(E[k]&&E[k]!==tgt&&S.ball.holder!==k&&r(k+'clk')<.5&&still(k)){this.start(k,'48A','clock',0);break}}
 }
}
