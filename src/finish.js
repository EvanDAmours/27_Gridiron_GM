import {headingOf} from './v26/locomotion.js';
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=sat(x);return x*x*(3-2*x)};
const pairs=[['LT','DL0'],['LG','DL1'],['C','S0'],['RG','DL2'],['RT','DL3'],['RB','LB1'],['TE','LB0']];
export function protection(S,motion){
 if(!['fg','punt'].includes(S.kind)||S.phase!=='live')return;
 const t=S.t,kick=S.ball.flight?.t0??.7;
 for(const [i,[ak,bk]] of pairs.entries()){
  if(S.kind==='punt'&&i>=5)continue;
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
export function finish(S,motion,teams,opts,contact,dt,flipped){
 const ev=S.result||S.ev,fg=S.kind==='fg';
 const flight=S.ball.flight;
 const tracking=fg&&flight&&S.t>=flight.t0+.48;
 if(S.phase!=='done'&&!(fg&&S.landed)&&!(S.phase==='fall'&&ev?.td&&!S.tackler)){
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
 for(const [i,e] of all.entries()){
  if(e.down>0||contact&&(contact.car===e.key||contact.def===e.key))continue;
  const m=motion.get(e.key),rank=friends.indexOf(e),hero=e===lead&&(winner||td),join=rank>=0&&rank<(winner?8:4);
  const w=m.exit??={age:0,x:m.kickOffset?.[0]??(fg?(e.side==='off'?-.75:.75):0),y:m.kickOffset?.[1]??(fg?Math.sin(i*2)*.32:0),phase:m.phase};
  w.age+=dt;const t=w.age-(hero||fg?0:.035*(i%6));
  if(t<=0)continue;
  const sign=(e.side==='off')===offNear?1:-1;
  const tyGoal=sign*26,dxGoal=(.74+.085*(i%5))*Math.abs(tyGoal-e.y-w.y);
  const dir=e.side==='off'?-1:1;
  const from=e.x+w.x,goal=from+dxGoal*dir;
  let tx=w.lane??=(goal< -8||goal>108?from-dxGoal*dir:goal),ty=tyGoal;
  if(!td&&!fg&&e===ball)continue;
  if(join||hero){
   const a=rank*2.4,rad=rank<3?2.2:3.8;
   tx=lead.x+(hero?0:Math.cos(a)*rad);ty=lead.y+(hero?0:Math.sin(a)*rad);
  }
  tx=Math.max(-8,Math.min(108,tx));ty=Math.max(-26,Math.min(26,ty));
  const dx=tx-e.x-w.x,dy=ty-e.y-w.y,d=Math.hypot(dx,dy);
  const speed=(join?6.3:fg?4.7:3.6)*(.8+.05*(i%5))*ease((t+(fg?.22:0))/.27);
  const step=hero?0:Math.min(d,speed*dt);
  if(d>.001){w.x+=dx*step/d;w.y+=dy*step/d}
  w.phase=(w.phase+step*.39)%1;
  m.shift=[w.x,w.y];m.speed=step/dt;
  if(hero||join&&d<.35){
   const beat=(t+i*.09)%1.15;
   m.lift=(winner?.56:.32)*Math.sin(Math.PI*sat((beat-.13)/.48));
   const cat=hero&&td?(w.dance??=['flex','bow','celebrate1','celebrate2','celebrate3'][Math.abs((Number(e.p?.num)||i)+Math.floor(g.clock||0)+Math.round(S.t*20))%5]):'cheer';
   const fresh=cat==='bow'||cat==='flex';
   if(fresh)m.lift=0;
   m.act={cat,stage:fresh?Math.min(4,Math.floor(t%1.15*5)):Math.min(3,Math.floor(beat*6)),heading:hero?0:headingOf(lead.x-e.x-w.x,lead.y-e.y-w.y),party:true};
  }else{
   m.act={cat:m.speed<.35?'idle':'jog',stage:Math.floor(w.phase*4),heading:headingOf(dx,dy)};
  }
 }
}

// Resolve only earned results. Preserve the airborne catch, breakup and tackle first.
export function reactions(S,motion,states,contact,dt){
 if(S.kind||S.phase!=='done')return;
 const ev=S.result||S.ev;
 if(!ev||ev.td||ev.turnover||ev.type==='penalty'||S.pickSix)return;
 const key=ev.type==='inc'?S.breakup?.key:ev.firstDown?S.ball.holder:null;
 const m=motion.get(key),role=states.get(key)?.role;
 if(!m)return;
 const belt=ev.type==='inc'&&role==='DB',point=ev.firstDown&&['WR','TE','RB'].includes(role)&&S.ents[key]?.side==='off';
 if(!belt&&!point)return;
 m.gestureAge=(m.gestureAge||0)+dt;
 const age=m.gestureAge-(contact?.car===key ? .19 : .025);
 if(age<0)return;
 m.shift=[0,0];m.speed=0;
 if(point&&contact?.car===key&&age<.14){
  m.act={cat:'contact_car',stage:age<.07?1:3,heading:contact.heading,contact:true};return
 }
 const t=age-(point&&contact?.car===key ? .14 : 0);
 m.act={cat:belt?'belt':'signal',heading:belt?0:60,stage:Math.min(7,Math.floor(t*10)),event:true};
}
