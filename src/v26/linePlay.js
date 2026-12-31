// Renderer-only line of scrimmage animation from authoritative engine assignments.
import {rig,blendRig,twoBone,add,sub,mul,len,deg} from './rig.js';
import {headingOf,wrapAngle} from './locomotion.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mod=x=>((x%1)+1)%1;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),over=S=>['presnap','tackle','fall','done'].includes(S.phase);
export function lineAssignments(S){
 const pairs=new Map(),used=new Set();if(over(S))return pairs;
 const all=Object.values(S.ents),addPair=(o,d,held)=>{
  if(!o||!d||o.side!=='off'||d.side!=='def'||used.has(o.key)||used.has(d.key)||o.down>0||d.down>0||S.ball.holder===o.key||S.ball.holder===d.key||S.wrap?.d===d)return;
  const gap=dist(o,d);if(gap>3.4)return;used.add(o.key);used.add(d.key);
  const pass=S.call?.startsWith('pass'),contact=gap<2.05,drive=pass?0:S.drive?.[d.key]||0;
  const end=held?d.heldUntil:S.shed[d.key],remain=Math.max(0,(end||S.t)-S.t);
  const move=!held&&pass&&remain<.34&&remain>.001?(d.move||'BULL RUSH'):'';
  let modeO=pass?'anchor':drive>=-.18?'drive':'yield',
      modeD=pass?'rush':drive>=-.18?'resist':'drive';
  if(!contact){modeO=pass?'set':'drive_set';modeD='getoff'}
  if(contact&&move==='SWIM')modeD='swim';
  else if(contact&&move==='SPIN')modeD='spin';
  else if(contact&&move==='BULL RUSH')modeD='bull';
  const dx=d.x-o.x,dy=d.y-o.y,exact=gap>.08?headingOf(dx,dy):90,nx=Math.sin(deg(exact)),ny=Math.cos(deg(exact));
  const sep=contact?Math.min(.67,Math.max(0,(2.14-gap)*.5)):0;
  // Symmetric *visual* spacing only. Both palms target the same midpoint;
  // do not move the authoritative physics locations or alter collision timing.
  const reach=contact?clamp((gap+2*sep)*.53*.5+.005,.43,.63):.36;
  const shared={gap,contact,remain,held,drive,reach,pass,combo:0};
  pairs.set(o.key,{...shared,other:d.key,mode:modeO,heading:exact,offset:[-nx*sep,-ny*sep]});
  pairs.set(d.key,{...shared,other:o.key,mode:modeD,heading:wrapAngle(exact+180),offset:[nx*sep,ny*sep]});
 };
 // Direct pickups, downfield blocks and post-shed holds have priority.
 for(const d of all)if(d.side==='def'&&d.heldUntil>S.t&&d.heldBy)addPair(S.ents[d.heldBy],d,true);
 for(const d of all)if(d.side==='def'&&d.mode==='rush'&&S.shed?.[d.key]>S.t)addPair(S.ents[S.olVs?.[d.key]],d,false);
 // The engine explicitly describes outside-zone center/guard combos through
 // olVs. Let the displaced guard provide a brief shoulder assist only while
 // close enough, then let him climb to his assigned linebacker. A free
 // center can also show a chip in pass protection, but never invent a hold.
 const guard={DL1:'LG',DL2:'RG'},isPass=S.call?.startsWith('pass');
 for(const [dk,ok] of Object.entries(S.olVs||{})){
  const d=S.ents[dk],o=S.ents[ok],primary=pairs.get(dk);
  if(!primary||!primary.contact||!d||!o||primary.held)continue;
  const explicit=!isPass&&ok==='C'&&guard[dk]&&S.t<.82;
  const helper=explicit?S.ents[guard[dk]]:isPass&&S.t<1.30&&!S.slideC?S.ents.C:null;
  if(!helper||used.has(helper.key)||helper.mode!=='block'||helper.down>0||helper.climbed)continue;
  const hd=dist(helper,d),span=dist(helper,o);
  if(hd>(explicit?3.25:2.15)||span<1.1||span>4.1)continue;
  const h=headingOf(d.x-helper.x,d.y-helper.y),n=[Math.sin(deg(h)),Math.cos(deg(h))];
  // Limited renderer-only movement towards opposite shoulder. The primary
  // and helper stay apart; neither changes engine collision or timing.
  const amount=clamp(hd-1.95,0,.90),side=Math.sign(helper.y-o.y)||1;
  const goal=[n[0]*amount,n[1]*amount];
  const crossSide=Math.sign((helper.x-d.x)*Math.cos(deg(primary.heading))-(helper.y-d.y)*Math.sin(deg(primary.heading)))||1;
  pairs.set(helper.key,{...primary,other:dk,heading:h,offset:goal,mode:'assist',combo:side,reach:clamp((hd-amount)*.53*.5+.04,.46,.63),contact:hd-amount<2.40});
  const p=pairs.get(ok);p.combo=-side;p.mode=isPass?'anchor':'drive';
  primary.combo=crossSide;primary.mode='split';
  used.add(helper.key);
 }
 return pairs;
}
const boxRole=r=>['OL','DL','TE','LB','RB','WR','DB'].includes(r);
export function lineStep(r,e,S,pair,dt){
 const role=r.role,pass=S.call?.startsWith('pass'),sp=Math.hypot(e.vx||0,e.vy||0),old=r.lineControl;
 if(over(S)||!boxRole(role)||e.down>0||S.ball.holder===e.key||S.wrap?.d===e||S.tackler===e&&S.phase==='tackle'){r.lineControl=null;r.lineExit=null;return null}
 // An uncovered center remains balanced in his protection rather than punching thin air.
 let setOnly=!pair&&e.side==='off'&&pass&&['block','protect'].includes(e.mode)&&sp<3.6;
 // Keep the last contact pose for a short real recovery rather than jumping
 // from a locked arm extension to a sprint cycle. Snapshot only actual holds.
 if(!pair&&old&&old.contact&&!r.lineExit){r.lineExit={elapsed:0,last:old.last,heading:old.heading,offset:old.offset.slice()}}
 if(pair)r.lineExit=null;
 if(!pair&&r.lineExit){
  const x=r.lineExit;x.elapsed+=dt;
  if(x.elapsed<.24&&x.last){
   const exit=Math.min(5,Math.floor(x.elapsed/.24*6)),h=sp>.6?headingOf(e.vx,e.vy):e.side==='off'?90:x.heading;
   const factor=x.elapsed/.24,heading=wrapAngle(x.heading+wrapAngle(h-x.heading)*factor*.78);
   const rec={...x.last,mode:e.side==='off'?'recover':'shed',stage:exit,entry:4,contact:false,heading,baseHeading:heading,offset:x.offset.map(v=>v*(1-factor)),exit,other:'release',combo:0,hand:0,load:sp>1.8?2:1};
   r.lineControl=null;return rec;
  }r.lineExit=null;
 }
 if(!pair&&!setOnly){
  if(old){r.lineRelease={heading:old.heading,offset:old.offset?.slice()||[0,0],time:.12};r.lineControl=null}
  return null;
 }
 const target=pair?.heading??90,mode=pair?.mode??'set',other=pair?.other??'set';
 let c=old;
 if(!c||c.other!==other){c={other,mode,heading:target,clock:0,phase:0,contactTime:0,contact:false,offset:[0,0]}}
 if(pair?.contact&&!c.contact)c.contactTime=0;
 c.contact=!!pair?.contact;c.contactTime+=dt;c.clock+=dt;c.mode=mode;
 c.heading=wrapAngle(c.heading+wrapAngle(target-c.heading)*Math.min(1,dt*17));
 const h=deg(c.heading),forward=(e.vx||0)*Math.sin(h)+(e.vy||0)*Math.cos(h),side=(e.vx||0)*Math.cos(h)-(e.vy||0)*Math.sin(h);
 // Ground-covering short steps only when moving; stationary anchor is stable.
 const amount=sp<.3?0:sp<1.4?1:2;
 if(amount)c.phase=mod(c.phase+dt*clamp(sp*.53/.33,.55,2.65));
 const direction=forward<-.3?-1:1, lateral=Math.abs(side)>Math.max(.65,Math.abs(forward)*1.2)?Math.sign(side):0;
 let kind=mode,stage=0;
 // Weight transfer comes from actual displacement and resistance. Recovery
 // steps are longer under a bull rush, not a perpetual cycle of bobbing.
 const load=pair?.contact?(forward<-.30||mode==='yield'?2:forward>.50||mode==='drive'||mode==='bull'?1:0):0;
 // Four alternating hand states, independently timed per matchup. Retraction
 // occurs one hand at a time while the opposite palm remains on the pad.
 const hash=[...e.key].reduce((a,b)=>a+b.charCodeAt(0),0);
 const hand=pair?.contact?Math.floor((c.contactTime*3.2+hash*.137)%4):0;
 if(pair?.contact&&c.contactTime<.17&& !['swim','spin','bull','assist','split'].includes(mode)){kind='strike';stage=Math.min(3,Math.floor(c.contactTime/.17*4))}
 else if(['swim','spin','bull'].includes(mode)){stage=Math.min(3,Math.floor(clamp((.34-pair.remain)/.34)*4))}
 const progress=clamp(c.clock/.18),entry=progress<1?Math.min(3,Math.floor(progress*4)):4;
 const reach=pair?.contact?Math.round(pair.reach/.07)*.07:.35;
 const goal=pair?.offset||[0,0];c.offset=c.offset.map((v,j)=>v+(goal[j]-v)*Math.min(1,dt*19));
 r.lineControl=c;r.lineRelease=null;
 const spin=kind==='spin'?[25,110,235,330][stage]:0;
 const result={mode:kind,phase:amount?Math.floor(c.phase*8):0,amount,dir:direction,lateral,stage,entry,reach:Math.round(reach*100),heading:wrapAngle(c.heading+spin),baseHeading:c.heading,offset:c.offset.slice(),contact:!!pair?.contact,other,hand,load,combo:pair?.combo||0,exit:0};
 c.last=result;return result;
}
export function lineRig(d){
 const [mode,phase,amount,dir,lateral,stage,entry,reach,handState=0,load=0,combo=0,exit=0]=d.line;
 const activity={kind:'line',phase:phase/8,mode,amount,dir,lateral,stage,reach:reach/100,hand:handState,load,combo,exit};
 let p=rig('block_engaged',d.build,{role:d.role,activity});
 // Hands target a shared point in front of the pads instead of repeatedly
 // flailing upward. Elbow pole goes out and slightly down; wrists remain aligned.
 const releasing=mode==='recover'||mode==='shed',ease=(exit+1)/6;
 const contact=!['set','drive_set','getoff','recover','shed'].includes(mode),strike=mode==='strike',swim=mode==='swim',spin=mode==='spin';
 p.arms=p.arms.map((a,i)=>{
  const s=i?1:-1,lead=i===0,shoulder=a.shoulder;
  let y=contact?activity.reach:.29, x=s*(contact?.145:.205), z=p.hip[2]+(mode==='set'?.33:.30);
  // One working hand resets/punches while the other maintains leverage.
  const active=(handState===1&&lead)||(handState===3&&!lead);
  if(contact&&!['spin','swim','strike'].includes(mode)){
   if(active){y-=.105;z+=.035;x+=s*.06}
   else if(handState===0||handState===2){y+=.022;z+=.018*(lead?1:-1)}
   if(load===2){y-=.022;z+=.025}
  }
  if(mode==='assist'){const inside=s===-combo;y=inside?activity.reach+.015:activity.reach-.20;x=inside?s*.09:s*.22;z+=inside?.035:-.02}
  if(mode==='split'){y=activity.reach-.015;x=s*.25;z+=.03*(lead?1:-1)}
  if(releasing){y=.32-.24*ease*(lead?1:.65);x=s*(.20+.055*ease);z-=.16*ease; if(mode==='shed'){y+=.20*(lead?ease:-ease*.55);z+=lead?.09:0}}

  if(strike){const u=(stage+1)/4;y=.30+(activity.reach-.30)*Math.min(1,u*1.65);z+=.035}
  if(mode==='drive'||mode==='rush'||mode==='bull'){z+=.005; y+=.035}
  if(mode==='yield'||mode==='resist'){y-=.018;z+=.025}
  if(swim&&lead){y=.24+.18*(stage/3);x=-.205;z=p.head[2]+.10*Math.sin((stage+1)*Math.PI/4)}
  if(swim&&!lead){y=activity.reach*.92;x=.12;z+=.025}
  if(spin){y=.23;x=s*.18;z+=.03}
  if(mode==='set'||mode==='getoff'||mode==='drive_set'){y+=.035*(lead?-1:1);z+=.05}
  // Attack one shoulder while the opposite hand controls the block.
  if(d.trench){
   const {kind,j,def,side}=d.trench,u=clamp((j-11)/8),reach=Math.sin(Math.PI*u);
   const lead=s===(def?-side:side);
   if(j<4){x=s*.19;y=.22+.06*j;z=p.hip[2]+(def?.24:.36)}
   else if(j<7){y=[.38,.57,.61][j-4];z=p.hip[2]+.35;x=s*(def?.205:.132)}
   else if(j<11){y=active?.38:.565;z=p.hip[2]+(active?.31:.38);x=s*(active?.20:.14)}
   else if(j<20){
    if(!def){
     const power=kind==='bull';
     y=.56-(power?.115:.17)*reach-(lead?.06:.18)*u;
     x=s*.14+side*(power?.055:.17)*u;
     z=p.hip[2]+.34+(power?.065:lead?.09:-.125)*reach;
    }else if(kind==='swim'){
     x=lead?-side*(.22-.39*u):side*.14;
     y=lead?.51-.34*reach:.55-.24*u;
     z=p.hip[2]+(lead?.33+.64*reach:.34-.16*reach);
    }else if(kind==='spin'){
     y=.50-.35*reach;x=s*(.16+.09*reach);z=p.hip[2]+.32+(lead?.12:-.07)*reach;
    }else{
     const rip=clamp((j-15)/4);
     y=.565-.15*rip;x=s*(.13+.09*rip);
     z=p.hip[2]+.32+(lead?-.18*Math.sin(Math.PI*rip)+.25*rip:-.14*rip);
    }
   }
  }
  const target=[p.hip[0]+x,y,z],pole=[s*.85,-.25,-.55];
  const [elbow,hand]=twoBone(shoulder,target,.315,.275,pole);
  return {...a,elbow,hand,open:!spin&&(!releasing||ease<.55),relaxed:releasing&&ease>.55,activation:releasing?.55:.78,wristFlex:active?-10:0};
 });
 p.ball=null;p.headTurn=0;
 if(d.trench){const {j,def,side,kind}=d.trench;
  if(j>=11&&j<20)p.headTurn=(def&&kind==='spin'?32:-15)*side*Math.sin(Math.PI*(j-11)/8);
 }
 if(releasing&&exit>=2){const to=rig(mode==='shed'?'runaccel_'+(1+Math.floor(phase*3)):'stance_'+d.role,d.build,{role:d.role});p=blendRig(p,to,(exit-1)/5,'line_release',{ball:'none'})}
 if(entry<4){const from=rig('stance_'+(d.role==='DL'?'DL':d.role==='OL'?'OL':d.role),d.build,{role:d.role});p=blendRig(from,p,(entry+1)/4,'line_entry',{ball:'none'})}
 return p;
}
