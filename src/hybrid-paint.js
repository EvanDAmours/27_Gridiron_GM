import {passPairs} from './rush48.js';
import {tackleView,projectContact} from './tackle47.js';
import {primeMotion45,motionCell45,motionRow45,motionStats45,pace45} from './motionCache45.js';
import {footwork45,plantOffset45} from './footwork45.js';
import {TrialDirector,TRIAL_COUNT,trialRole as trialRoleOf} from './trials/live.js';
const trials=new TrialDirector();
import {receptionPlan,receptionGeometry,breakupGeometry} from './interaction45.js';
import {truckSheet} from './truck42.js';
import {primeStrides,strideCell,strideStats,strideFamily} from './stride40.js';
import {contactDirection} from './v26/tackleMotion.js';
import {supportDistance,DUTY} from './v26/footRig.js';
import {chooseMove,cells as moveCells,prepareMoves,resetBags,names as moveNames} from './gestures38.js';
import {signature} from './broadcast37.js';
import {championSheet} from './champion37.js';
const stageBanks=new Map();
async function loadStage({team,kit}){
 const key=team+'-'+kit,path=(import.meta.env?.BASE_URL??"/")+'qa/champs37/'+key;
 const [sheet,meta]=await Promise.all([image(path+'.webp?v=39'),fetch(path+'.json?v=39').then(r=>r.json())]);
 stageBanks.set(key,{sheet,...meta});
 metrics.decodedMiB+=616*308*4/1048576;
}
function stageCast(team,away){
 const kit=away?'away':'home',key=team.ab+'-'+kit;
 const bank=stageBanks.get(key);if(!bank||!enabled||!loaded)return;
 const players=[];
 for(const [id,p] of byId){
  if(!id.startsWith(team.ab+'|'+kit+'|')||p.role==='QB')continue;
  const poses=['celebrate1','celebrate2','celebrate3','cheer','idle'].map(cat=>rows.get([team.ab,p.role,p.bankNumber,kit,cat].join('|'))).filter(Boolean);
  if(!poses.length)continue;
  const sig=signature(p),frames=poses[(Math.floor(sig.beat*10))%Math.min(3,poses.length)];
  players.push({p,sig,frames:frames.filter(f=>f.yaw===frames[0].yaw).sort((a,b)=>a.stage-b.stage)});
 }
 return {...bank,players};
}
import {litCell,resetLight} from './light32.js';
import {motionSheetAsync} from './motion34.js';
const details=new Map();
function register(team,kit,id,atlas,{x,y,names}){
 const poses={};
 names.forEach((name,i)=>{
  poses[name]=[0,1].map(j=>({c:{atlas,x:x+96*i,y:y+104*j,w:96,h:104,ox:24,oy:12}}));
 });
 details.set([team,kit,id].join('|'),poses);
}
async function loadDetails({team,kit}){
 const base=(import.meta.env?.BASE_URL??"/")+'qa/motion34/'+team+'-'+kit;
 const [atlas,meta]=await Promise.all([image(base+'.webp?v=34'),fetch(base+'.json?v=34').then(r=>r.json())]);
 for(const id in meta)register(team,kit,id,atlas,meta[id]);
 metrics.decodedMiB+=atlas.naturalWidth*atlas.naturalHeight*4/1048576;
}
function detailAction(S,e,m){
 const t=S.t,has=e.key===S.ball.holder;
 if(e.key==='QB'){
  if(S.phase==='presnap'){
   const beat=(m.clock*m.sig.tempo+m.sig.beat)%3.3;
   if(['blitz','allout'].includes(S.scheme)&&beat>.28&&beat<.91)return 'point';
   if(beat>1.22&&beat<1.70)return beat>1.34&&beat<1.51?'clap':'open';
  }
  if(S.phase==='live'&&has&&e.mode==='set')return e.braced?'brace':e.readSide<0?'readLeft':'readRight';
  if(S.platform&&S.platform!=='set'&&S.phase==='live'&&t-S.thrownAt<.24)return S.platform;
 }
 if(has&&S.phase==='carry'&&!S.wrap){
  if(S.move?.key===e.key&&S.move.kind==='stiff'&&t-S.move.at<.25)return 'extend';
  if(t<S.recoverUntil&&t>S.recoverUntil-.19)return 'balance';
  if(S.toeAt!=null&&t-S.toeAt<.24)return 'toe';
 }
}
import {pose31} from './stance31.js';
const stances=new Map(),substitutes=new Map();
async function loadStances({team,kit}){
 const root=(import.meta.env?.BASE_URL??"/")+'qa/stances/'+team+'-'+kit;
 const [ids,atlas]=await Promise.all([fetch(root+'.json?v=34').then(r=>r.json()),image(root+'.webp?v=34')]);
 stances.set(team+'|'+kit,{ids,atlas});
}
function stanceCell(team,kit,id,sign,index){
 const bank=stances.get(team+'|'+kit);if(!bank||id==null)return null;const j=bank.ids.indexOf(id);
 const c={x:0,y:0,w:144,h:136,ox:0,oy:0};
 if((index?j>0:j===0)&&!customIds.has([team,kit,id].join('|'))){
  const cache=bank.cells??=new Map(),k=j*100+index*2+Number(sign>0);
  if(!cache.has(k))cache.set(k,{c:{...c,x:144*Math.max(0,index-1),y:136*(2*j+(sign>0?1:0)),atlas:bank.atlas}});
  return cache.get(k);
 }
 const key=[team,kit,id,sign,index].join('|'),profile=byId.get([team,kit,id].join('|'));
 if(!profile)return null;
 if(!substitutes.has(key))substitutes.set(key,{c:{...c,atlas:pose31(profile,team,kit,sign,index,cv)}});
 return substitutes.get(key);
}
const customIds=new Set();
import {paintRear} from './run-in.js';
import {carrierMove} from './v26/runnerMoves.js';
import {expandAtlasMeta} from './atlas-meta.js';
import {loadScenePeople,drawScenePerson,scenePeopleMetrics} from './scene-people.js';
import {kickArt} from './placekick.js';
import {protection,finish,reactions} from './finish.js';
// Live engine visual adapter. No writes to native positions, assignments, ball, RNG,
// controls or results. A loaded action bank is the baseline, not a legacy bitmap.
import {PlayChoreography} from './v26/playChoreography.js';
import {fieldSignature,bankNumber,rosterAppearance} from './v26/rosterAppearance.js';
import {FullEngineLayer,native,descriptorKey} from './v26/fullEngine.js';
import {headingOf,visualYaw,wrapAngle,cadenceForSpeed} from './v26/locomotion.js';
import {tacklePhases} from './v26/tackleMotion.js';
import {sidelineDescriptor} from './v26/sideline.js';
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=(a,b)=>Math.abs(wrapAngle(a-b));
const layer=new FullEngineLayer({canvasFactory:cv,budget:0});
const rows=new Map(),sideRows=new Map(),motion=new Map(),choreography=new PlayChoreography();
let identities={},identityOK=true,byId=new Map();
const metrics={stride12:0,stride24:0,exact:0,approx:0,legacy:0,sideHybrid:0,sideLegacy:0,pair:0,pairedActorFrames:0,workerFrames:0,workerErrors:0,renderErrors:0,decodedMiB:0,atlasLoaded:0,movingFrames:0,staticMoving:0,contactFrames:0,blockFrames:0,receiveFrames:0,postplayFrames:0,missingIdentity:0,specialTeamsFrames:0,specialTeamsHybridFrames:0,specialTeamsFallbackFrames:0,actionCounts:{},missingKeys:{},identityMismatches:0,catchTransitions:0,aerialFrames:0,celebrationFrames:0,breakupFrames:0,diveFrames:0};
let enabled=true,loaded=false,game=null,frame=null,lastState=null,lastTime=null,lastMode='',lastReplay=null,lastVisualAt=0,lastStatus='',worker=null;
let lastContact=null;
let lastInit=-1e9;
function logError(e){metrics.renderErrors++;lastStatus=String(e).slice(0,180);if(metrics.renderErrors<=4)console.warn('hybrid',e)}
const image=url=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error(url));im.src=url});
function indexFrame(team,k,d,c){
 if(k.startsWith('side:')){layer.cache.set(team+"|"+descriptorKey(d),c);const key=[team,d.kit,d.pose,d.build,d.skin].join('|');if(!sideRows.has(key))sideRows.set(key,[]);sideRows.get(key).push({d,c});return}
 const p=k.split('|'),key=[team,...p.slice(0,4)].join('|');if(!rows.has(key))rows.set(key,[]);rows.get(key).push({k,yaw:Number(p[4]),stage:Number(p[5]),d,c});
}
// Only the two uniforms in this match remain decoded. The old combined
// The same team/kit banks are used by the equipment review.
let activeMatch='',activeKits=new Set();
// (a club whose art was redrawn gets a new address, so a copy saved by the offline worker isn't reused)
const artRev={JAX:45};
async function init(progress,match=[{team:'NYG',kit:'home'},{team:'NYG',kit:'away'}],onPeople){
 lastInit=performance.now();
 const key=JSON.stringify(match);if(loaded&&activeMatch===key){onPeople?.();return}
 loaded=false;frame=null;activeMatch='';activeKits.clear();banked.clear();resolved.clear();careerJobs.clear();rows.clear();sideRows.clear();layer.cache.clear();identities={};byId.clear();metrics.atlasLoaded=0;metrics.decodedMiB=0;
 const packs=(await Promise.all(match.flatMap(({team,kit})=>['','-special','-moves'].map(async suffix=>{const dir=(import.meta.env?.BASE_URL??"/")+"qa/teams/"+team+'/'+kit+suffix;const res=await fetch(dir+'/meta.json?v=30');if(!res.ok){if(suffix)return null;throw Error(team+' '+kit+' bank unavailable')}return {team,kit,dir,meta:expandAtlasMeta(await res.json())}})))).filter(Boolean);
 stageBanks.clear();details.clear();stances.clear();substitutes.clear();customIds.clear();
 await Promise.all([loadScenePeople(match).then(()=>onPeople?.()),...match.map(loadStances),...match.map(loadDetails),...match.map(loadStage)]);
 const total=packs.reduce((n,p)=>n+p.meta.pageSizes.length,0);
 for(const {team,kit,dir,meta} of packs){
  for(const [id,profile] of Object.entries(meta.profiles)){identities[[team,kit,id].join('|')]=profile;byId.set([team,kit,profile.id].join('|'),{...profile,bankNumber:id.split('|')[1]});const [role,num]=id.split('|');(banked.get(team+'|'+kit)||banked.set(team+'|'+kit,[]).get(team+'|'+kit)).push({role,num,name:profile.name,id:profile.id})}
  const groups=Array.from({length:meta.pageSizes.length},()=>[]);meta.cells.forEach((c,i)=>groups[c.page].push(i));
  for(let first=0;first<groups.length;first+=2)await Promise.all(groups.slice(first,first+2).map(async(list,j)=>{const p=first+j,im=await image(dir+'/page-'+p+'.webp?v='+(artRev[team]||30)/* (every page ships as lossless WebP: the same pixels as the PNG handoff, smaller; the metadata still says png) */);for(const i of list)indexFrame(team,meta.keys[i],meta.descriptors[i],{atlas:im,...meta.cells[i]});metrics.atlasLoaded++;metrics.decodedMiB+=im.naturalWidth*im.naturalHeight*4/1048576;progress?.(metrics.atlasLoaded,total)}));
 }
 await loadTrucks(match);
 prepareMoves(byId,cv);primeStrides(byId,cv);primeMotion45(byId,cv);activeMatch=key;activeKits=new Set(match.map(({team,kit})=>team+'|'+kit));loaded=true;
}
// (the custom pro's extra sheets are drawn a pose at a time with a frame between, so the loading flyover
// keeps moving; nothing is installed until every picture exists)
const tick=()=>new Promise(r=>setTimeout(r,0));
// His extra sheets (the trophy poses for a QB, the running sheet, the stance frames, a back's stiff-arm) are drawn
// from his look: about fifteen seconds on a phone, so they're drawn once and kept for the session. The career home
// screen draws them in the background (prewarmCareer) and kickoff picks them up (or waits for the one under way).
const made=new Map();
function extrasFor(team,kit,role,profile){
 const k=[team,kit,role,JSON.stringify({...profile,bankNumber:undefined})].join('|');
 if(made.has(k))return made.get(k);
 const job=(async()=>{
  const champ=role==='QB'?championSheet({...profile,role},team,kit,cv):null;if(champ)await tick();
  const sheet=['QB','WR','TE','RB'].includes(role)?await motionSheetAsync(profile,team,kit,cv,tick):null;
  const subs=[];
  if(role==='QB'||role==='WR'||role==='RB'||role==='DB'){
   for(const sign of [-1,1])for(let i=role==='QB'?0:1;i<=(role==='QB'?0:9);i++){
    subs.push([[team,kit,profile.id,sign,i].join('|'),{c:{atlas:pose31(profile,team,kit,sign,i,cv),x:0,y:0,w:144,h:136,ox:0,oy:0}}]);
    await tick();
   }
  }
  const truck=role==='RB'?await truckSheet(profile,team,kit,cv,tick):null;
  return {champ,sheet,subs,truck};
 })();
 job.catch(()=>made.delete(k));
 made.set(k,job);while(made.size>4)made.delete(made.keys().next().value);/* (his home and away, and a look he just changed) */
 return job;
}
async function addCustom(team,kit,role,num,profile,pack){
 activeMatch='';
 const {champ,sheet,subs,truck}=await extrasFor(team,kit,role,profile);
 if(champ)stageBanks.set(team+'-'+kit,champ);
 if(sheet)register(team,kit,profile.id,sheet.c,{x:0,y:0,names:sheet.names});
 customIds.add([team,kit,profile.id].join("|"));substitutes.clear();
 for(const [k,v] of subs){substitutes.set(k,v);metrics.decodedMiB+=144*136*4/1048576}
 // Atomically install only after all baked images exist.
 for(const key of [...rows.keys()])if(key.startsWith([team,role,num,kit].join('|')+'|'))rows.delete(key);
 for(let i=0;i<pack.keys.length;i++){const c=pack.cells[i];indexFrame(team,pack.keys[i],null,{...c,atlas:pack.pages[c.page]})}
 identities[[team,kit,role,num].join('|')]=profile;byId.set([team,kit,profile.id].join('|'),{...profile,bankNumber:num});
 if(truck)registerTruck(team,kit,profile,truck);
 prepareMoves(byId,cv);primeStrides(byId,cv);primeMotion45(byId,cv);metrics.decodedMiB+=pack.pages.reduce((n,c)=>n+c.width*c.height*4/1048576,0);
}
function registerTruck(team,kit,p,atlas){
 const num=p.bankNumber??p.number;
 for(let row=0;row<2;row++)for(let stage=0;stage<8;stage++)indexFrame(team,[p.role,num,kit,'truck',row?75:-75,stage].join('|'),null,{atlas,x:stage*96,y:row*104,w:96,h:104,ox:24,oy:12});
 metrics.decodedMiB+=atlas.width*atlas.height*4/1048576;
}
async function loadTrucks(match){
 for(const {team,kit}of match){
  const players=[...byId.values()].filter(p=>p.role==='RB'&&byId.get([team,kit,p.id].join('|'))===p);
  let bank,atlas;
  const root=(import.meta.env?.BASE_URL??"/")+'qa/truck42/'+team+'-'+kit;
   try{const r=await fetch(root+'.json?v=42');if(r.ok){bank=await r.json();atlas=await image(root+'.webp?v=42')}}catch{}
  for(const p of players){
   if(bank?.ids.includes(p.id)){
    const j=bank.ids.indexOf(p.id),c=cv(768,208);c.getContext('2d').drawImage(atlas,0,j*208,768,208,0,0,768,208);registerTruck(team,kit,p,c);
   }else registerTruck(team,kit,p,await truckSheet(p,team,kit,cv));
  }
 }
}
function choose(team,role,num,kit,cat,yaw,stage){
 if(cat==='idle'&&Math.abs(yaw)<20&&rows.has([team,role,num,kit,'detail'].join('|')))cat='detail';
 const list=rows.get([team,role,num,kit,cat].join('|'));if(!list?.length)return null;
 // Exact stage plus quantized view selects one stable directional pose.
 const bucket=stage*361+Math.round(yaw+180);
 if(list.hits?.has(bucket))return list.hits.get(bucket);
 const order=cat.startsWith('contact_')?[0,2,4,1,3]:null;let best=null,cost=Infinity;for(const f of list){const score=Math.abs((order?.[stage]??stage)-(order?.[f.stage]??f.stage))*500+angle(yaw,f.yaw);if(score<cost){best=f;cost=score}}if(Number.isFinite(bucket)&&!(list.hits?.size>=180))(list.hits??=new Map()).set(bucket,best);return best;
}
function stepMotion(S,dt,replay){
 const over=['tackle','fall','done'].includes(S.phase), qb=S.ents.QB, holder=S.ents[S.ball.holder], focus=holder||S.ball;
 for(const e of Object.values(S.ents)){
  let m=motion.get(e.key);if(!m){m={sig:signature(e.p),x:e.x,y:e.y,phase:(Object.keys(S.ents).indexOf(e.key)*.173)%1,heading:e.side==='off'?90:-90,clock:0,speed:0,post:0};motion.set(e.key,m)}
  let dx=e.x-m.x,dy=e.y-m.y,ds=Math.hypot(dx,dy),sp=ds/Math.max(.016,dt);
  // Movement follows the actual world displacement, including slide-to-spot,
  // not a lingering engine velocity after the simulation stops ticking.
  if(ds>3.4||S.phase==='presnap'){ds=0;sp=0;dx=dy=0}
  m.clock+=dt;m.x=e.x;m.y=e.y;m.speed=sp;m.distance=ds;
  if(sp>.35){const desired=headingOf(dx,dy);m.heading=wrapAngle(m.heading+wrapAngle(desired-m.heading)*Math.min(1,dt*(sp>3?16:10)));const gait=sp>5?'runhuman':'runjog';m.phase=(m.phase+cadenceForSpeed(sp,gait,.50)*dt)%1}
  else if(S.phase==='presnap')m.heading=e.side==='off'?90:-90;
  else{
   // Settled receivers look back to the QB until the throw, then everyone
   // follows the actual ball. Defenders who are waiting face their matchup.
   const target=over||S.phase==='carry'||S.ball.flight?focus:e.side==='off'?qb:(S.ents[layer.states.get(e.key)?.coverInfo?.receiver]||qb);
   if(target&&target!==e&&Math.hypot(target.x-e.x,target.y-e.y)>.35){
    const h=headingOf(target.x-e.x,target.y-e.y);m.heading=wrapAngle(m.heading+wrapAngle(h-m.heading)*Math.min(1,dt*5.5));
   }
  }
  if(over){if(m.whistle==null){m.whistle=m.clock;m.post=m.heading}m.postAge=m.clock-m.whistle}else{m.whistle=null;m.postAge=0}
  m.shift=null;m.act=null;m.lift=0;
  if(!S.kind&&e.plant>0&&sp>1&&!['X','SLOT','Z','TE','RB'].includes(e.key))m.phase=e.outside<0?.02:.52;
  if(!S.kind&&S.phase==='live'&&e.jam&&S.t<e.jam.until){
   const rival=S.ents[e.jam.other];
   if(rival&&Math.hypot(e.x-rival.x,e.y-rival.y)<2.75){
    m.act={cat:'block',heading:e.side==='off'?90:-90,stage:Math.floor(S.t*16)%3};
    m.shift=[(e.side==='off'?1:-1)*.33*Math.sin(S.t/e.jam.until*Math.PI),0];
   }
  }
  if(!S.kind&&S.phase==='carry'&&S.wrap&&e===S.wrap.d)m.act={cat:'contact_def',heading:headingOf(holder.x-e.x,holder.y-e.y),stage:0,contact:true};
  if(!S.kind&&S.phase==='tackle'&&e.key===S.assist?.key&&holder){
   const dt=Math.max(0,S.t-S.endAt+1);
   m.act={cat:'contact_def',heading:headingOf(holder.x-e.x,holder.y-e.y),stage:dt<.2?0:dt<.5?1:2,contact:true};
  }
  if(e.down>0&&e.recoil&&!['down','dive','layout'].includes(e.recoil))m.act={cat:'back',heading:e.side==='off'?90:-90,stage:Math.floor(m.clock*11)%4};
  if(S.phase==='fall'&&S.dropPick?.key===e.key&&S.t-S.dropPick.at>.14)m.act=S.t-S.dropPick.at<.42?{cat:'breakup',heading:0,stage:2,event:true}:{cat:'idle',heading:0,stage:1};
  const grab=S.result?.pen;
  if(S.phase==='fall'&&grab?.kind==='dpi'&&grab.player?.id===e.p?.id&&e.side==='def'&&S.t<S.endAt-.44)m.act={cat:'block',heading:-90,stage:1};
  const f=S.ball.flight;
  if(f&&!S.kind&&f.target&&f.T>.8&&f.t0+f.T-S.t>.31){
   if(e.key===f.target&&f.comeback)m.act={cat:'look',heading:-90,stage:Math.floor(m.phase*6)};
   if(e.side==='def'&&S.cover[f.target]===e.key&&S.t>f.t0+.24&&S.t<f.t0+.75&&e.key.startsWith('CB'))
    m.act={cat:'trailread',heading:m.heading,stage:Math.min(2,Math.floor((S.t-f.t0-.24)*5)),event:true};
  }

 }
}
function begin(S,cam,teams,opts){
 frame=null;if(!enabled||!loaded||!S?.ents||!S.ball)return;
 // Kicking sequences reuse the loaded bank and dedicated kicking poses;
 // native kick/flick physics are untouched.
 if(S.kind)metrics.specialTeamsFrames++;
 try{
  const now=opts.time??0,m=game?.mode||'',replay=m==='replay';
  const reset=!lastState||(!replay&&lastState!==S)||(replay&&(lastReplay!==game?.replay||S.t<(lastState?.t??0)))||lastMode!==m&&lastMode==='replay';
  if(reset){layer.reset();motion.clear();choreography.reset();trials.reset();identityOK=true;lastTime=null;lastContact=null;lastVisualAt=0;layer.contact=null}
  else if(replay)layer.current=S;
  // Update the animation controller at 30 Hz or whenever an engine phase
  // actually changes. Carry the entire elapsed time, not 1/60 for a 1/30 tick.
  const t=performance.now();
  if(reset||S.phase!==lastPhase||!game?.paused&&t-lastVisualAt>=28){
   const dt=clamp(lastTime==null?1/60:Math.abs(now-lastTime)||((t-lastVisualAt)/1000),1/120,.08);
   if(S.kind){specialStep(S,teams,dt);stepMotion(S,dt,replay)}else{layer.step(S,dt);stepMotion(S,dt,replay);choreography.update(S,dt,motion);layer.beginDraw();}
   protection(S,motion);
   finish(S,motion,teams,opts,layer.contact,dt,game?.flipped);
   reactions(S,motion,layer.states,layer.contact,dt);
   if(!S.kind)choreography.spaceContest(S,motion,cam.man||1);
   /* (presentation only: a fault in it must never cost the frame its clock or the rest of the update) */
   if(!S.kind&&!replay)try{trials.update(S,dt,motion)}catch(err){trials.reset();logError(err)}
   lastTime=now;lastVisualAt=t;lastPhase=S.phase;
  }
  if(reset){for(const e of Object.values(S.ents)){const r=layer.states.get(e.key),t=e.side==='off'?teams.user:teams.opp,away=t?.isAway!=null?!!t.isAway:e.side==='def'?!teams.userAway:!!teams.userAway;if(e.p?.face?.career)careerLook(t?.ab,away?'away':'home',e.p);if(!r||!resolve(t?.ab,away?'away':'home',e.p,r.role)){identityOK=false;metrics.identityMismatches++;lastStatus='No bank figure for '+(e.p?.name||e.key)+' ('+(r?.role||'no role')+')';(metrics.unbaked||={})[(t?.ab||'?')+' '+(r?.role||'?')+' #'+(e.p?.num??'?')+' '+(e.p?.name||e.key)+' key '+e.key]=1}}}
  pace45(S.phase==='live'||S.phase==='carry'||S.phase==='loose');
  if(!S.kind&&S.phase==='live')for(const e of Object.values(S.ents)){
   if(!['X','SLOT','Z','TE','RB'].includes(e.key)||!e.path?.length)continue;
   const speed=Math.hypot(e.vx,e.vy),a=e.path[0],b=e.path[1],distance=Math.hypot(a.x-e.x,a.y-e.y);
   if(speed<2||distance>speed*speed/Math.max(8,e.acc*2)+1.5)continue;
   const t=teams.user,kit=(t.isAway??teams.userAway)?'away':'home',id=id45of(t.ab,kit,e),h=motion.get(e.key)?.heading??90;
   if(b){const diff=wrapAngle(headingOf(b.x-a.x,b.y-a.y)-h);if(Math.abs(diff)>25)motionRow45(id,'routecut_'+(diff>0?'left':'right'),visualYaw(h*(cam.fx||1)),{priority:8,warm:true})}
   else if(e.stop)motionRow45(id,'brakestep',visualYaw(h*(cam.fx||1)),{priority:8,warm:true});
  }
  if(!S.kind&&S.phase==='carry'&&!layer.contact){
   const c=S.ents[S.ball.holder];if(c){let d,gap=3.5;for(const rival of Object.values(S.ents))if(rival.side!==c.side&&!(rival.down>0)){const q=Math.hypot(rival.x-c.x,rival.y-c.y);if(q<gap){gap=q;d=rival}}
    if(d){const heading=motion.get(c.key)?.heading??90,approach=headingOf(c.x-d.x,c.y-d.y),kind=contactDirection(c,d,heading);
     pair47(S,{heading,approach,type:kind,car:c.key,def:d.key,stage:1},teams,cam.fx||1,10);
    }
   }
  }
  if(!S.kind&&S.ball.flight?.target){
   const f=S.ball.flight,e=S.ents[f.target];
   if(e){const g=receptionGeometry(S,e,f),d=S.ents[g.defender];
    for(const [actor,geom,kind] of [[e,g,'catch45'],[d,d&&breakupGeometry(S,d,f),'break45']])if(actor&&geom){
     const t=actor.side==='off'?teams.user:teams.opp,kit=(t.isAway!=null?t.isAway:actor.side==='def'?!teams.userAway:teams.userAway)?'away':'home',id=id45of(t.ab,kit,actor),yaw=visualYaw((motion.get(actor.key)?.heading||90)*(cam.fx||1));
     const fx=cam.fx||1,plan=actor===e?(choreography.approach?.t0===f.t0&&choreography.approach.key===e.key?choreography.approach.plan:receptionPlan(g,motion.get(e.key)?.heading??90)):null;
     const view=plan?visualYaw(plan.heading*fx):yaw;
     motionRow45(id,kind+':'+geom.kind,view,{mode:'event',side:geom.away,priority:12,plan,fx,warm:true});
     if(actor===e)motionRow45(id,'approach45:'+geom.kind,view,{mode:'event',side:geom.away,priority:13,plan,fx,warm:true});
    }
   }
  }
  const trench=passPairs(S,layer.states,cam.fx||1,(e,clip,yaw,opts)=>{
   const t=e.side==='off'?teams.user:teams.opp,kit=(t.isAway??(e.side==='off'?teams.userAway:!teams.userAway))?'away':'home';
   return motionRow45(id45of(t.ab,kit,e),clip,yaw,opts);
  });
  lastState=S;lastMode=m;lastReplay=game?.replay;if(identityOK){frame={S,teams,trench,pair:layer.contact?pair47(S,layer.contact,teams,cam.fx||1,18):null,snap:kickArt(S,motion,cam.man||1)};if(S.kind)metrics.specialTeamsHybridFrames++}else if(S.kind)metrics.specialTeamsFallbackFrames++;
 }catch(e){logError(e)}
}
let lastPhase='';
// Who to draw for a man on the field (franchise rosters change: trades, free agency, the draft, injuries, and the
// league's own player ids are its own, not the bake's). In order: a player baked by id (a custom career player), a
// banked player by name in this role, else a same-role teammate from the club's bank as a stand-in (the right
// uniform; his number may differ), the same one for him every snap. Null only when the club has no one in the role.
const banked=new Map(),resolved=new Map();
const fnv=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
const POS_ROLE=p=>{const s=String(p||'').toUpperCase();return s==='QB'?'QB':/^(RB|HB|FB)$/.test(s)?'RB':s==='TE'?'TE':/^(WR|X|Z|SLOT)$/.test(s)?'WR':/^(LT|LG|C|RG|RT|OL|OT|OG|G|T)$/.test(s)?'OL':/^(DL|DE|DT|NT|EDGE)$/.test(s)?'DL':/^(LB|ILB|OLB|MLB)$/.test(s)?'LB':/^(CB|S|FS|SS|DB|NB)$/.test(s)?'DB':s==='K'?'K':s==='P'?'P':null};
// A career player you designed (his look rides on p.face.career): his own frames, baked from that look once and
// kept in the browser (career-sprites.js). The game loads them behind the kickoff loading bar (prepareCareer), so
// his walk-out is ready for his first snap whenever it comes; the career home screen bakes them ahead of time
// (prewarmCareer). If they're still missing on the field he plays as a stand-in and switches when they land.
// Installed under his own key so no banked teammate's frames are touched.
const careerJobs=new Map();
async function careerProfile(p){
 const look=p?.face?.career,role=POS_ROLE(p?.pos);if(!look||!role||role==='K'||role==='P')return null;
 const [cs,{normalize},{appearanceFrom}]=await Promise.all([import('./career-sprites.js'),import('./v26/appearance.js'),import('./careerAppearance.js')]);
 const a=normalize({...appearanceFrom(look),name:p.name,number:p.num,position:role}),q={...p,appearance:cs.teamAppearance(a)};
 return {cs,prof:{personality:look.personality||'Leader',id:p.id,name:p.name,number:p.num,role,build:a.build,appearance:rosterAppearance(q,role),portrait:rosterAppearance(q,role,'portrait'),signature:fieldSignature(q,role)}};
}
function careerLook(team,kit,p,progress){
 if(!p?.face?.career||!team)return Promise.resolve(false);
 const ask=[team,kit,p.id].join('|');if(careerJobs.has(ask))return careerJobs.get(ask);
 metrics.careerBake='start';
 const job=(async()=>{
  const c=await careerProfile(p);if(!c)return false;const {cs,prof}=c,role=prof.role;
  metrics.careerBake='cache';let pack=await cs.bakeCareer(team,kit,prof,null,true);
  if(!pack){metrics.careerBake='bake';pack=await cs.bakeCareer(team,kit,prof,(n,tot)=>{metrics.careerBake=n+'/'+tot;progress?.(n,tot)})}
  if(!pack||!activeKits.has(team+'|'+kit))return false;
  const num='C'+p.num,keys=pack.keys.map(k=>{const s=k.split('|');s[1]=num;return s.join('|')});
  const was=activeMatch,truck=addCustom(team,kit,role,num,{...prof,bankNumber:num},{...pack,keys});activeMatch=was;await truck;/* (the same matchup needs no reload for it) */
  for(const k of [...resolved.keys()])if(k.startsWith(team+'|'+kit+'|'))resolved.delete(k);
  metrics.careerBaked=(metrics.careerBaked||0)+1;return true;
 })().catch(e=>{careerJobs.delete(ask);logError(e);return false});
 careerJobs.set(ask,job);return job;
}
// before kickoff, after init: his frames for today's kit, installed (a first bake reports its progress)
const prepareCareer=(team,kit,p,progress)=>enabled&&loaded?careerLook(team,kit,p,progress):Promise.resolve(false);
// off the field (the career home screen): bake his home and away frames into the browser's store, one after the
// other, if they aren't there already; nothing is loaded into the game
// His club's art is also fetched ahead (not opened: that takes memory a phone needs), so the offline store has it
// and the pregame only downloads the other club. The kit for his next game goes first.
async function prewarmCareer(team,p,first='home'){
 try{const c=await careerProfile(p);if(!c||!team)return;const kits=first==='away'?['away','home']:['home','away'];
  await prefetchTeam(team,kits[0]);
  for(const kit of kits){
   /* (the other kit waits through a pregame and while a game is on: it would slow the load and cost the field frames on a phone) */
   while(kit!==kits[0]&&((game&&!game.dead)||performance.now()-lastInit<30000))await new Promise(r=>setTimeout(r,2000));
   await c.cs.ensureBaked(team,kit,c.prof);await extrasFor(team,kit,c.prof.role,c.prof);
  }
 }catch{/* the game makes them at kickoff instead */}
}
async function prefetchTeam(team,kit){
 const root=(import.meta.env?.BASE_URL??"/")+"qa/teams/"+team+'/'+kit;
 for(const suffix of ['','-special','-moves'])try{
  const res=await fetch(root+suffix+'/meta.json?v=30');if(!res.ok)continue;const meta=await res.json();
  for(let p=0;p<(meta.pageSizes?.length||0);p++)await fetch(root+suffix+'/page-'+p+'.webp?v='+(artRev[team]||30)).then(r=>r.blob()).catch(()=>{});
 }catch{/* the pregame loads it */}
}
// The V45-V48 motion rows are keyed by the bank figure a player is drawn as (his own, or the bank man the
// game matched him to: resolve), not the league's player id, which the banks don't know.
function id45of(team,kit,e){const w=resolve(team,kit,e?.p,layer.states.get(e?.key)?.role);return [team,kit,w?.bid??e?.p?.id].join('|')}
function resolve(team,kit,p,role){
 if(!p||!team)return null;const k=[team,kit,p.id??p.name,role||''].join('|');if(resolved.has(k))return resolved.get(k);
 const list=banked.get(team+'|'+kit)||[],own=byId.get([team,kit,p.id].join('|'));let out=null;
 if(own&&(!role||own.role===role))out={role:own.role,number:own.bankNumber??own.number,exact:true,bid:own.id};
 if(!out){const named=list.find(x=>x.name===p.name&&String(x.num)===String(p.num)&&(!role||x.role===role))||list.find(x=>x.name===p.name&&(!role||x.role===role));if(named)out={role:named.role,number:named.num,exact:true,bid:named.id}}
 const want=role||POS_ROLE(p.pos);
 if(!out&&want){const same=list.filter(x=>x.role===want);if(same.length){const x=same[fnv(p.id??p.name)%same.length];out={role:want,number:x.num,exact:false,bid:x.id}}}
 if(out){metrics.exactIds??=0;metrics.standIns??=0;if(out.exact)metrics.exactIds++;else metrics.standIns++}
 resolved.set(k,out);return out;
}
function specialStep(S,teams,dt){
 for(const e of Object.values(S.ents)){
  const t=e.side==='off'?teams.user:teams.opp,kit=(t.isAway!=null?t.isAway:e.side==='def'?!teams.userAway:teams.userAway)?'away':'home';
  const p=resolve(t.ab,kit,e.p,null);if(p)layer.states.set(e.key,{role:p.role,number:p.number,q:{heading:motion.get(e.key)?.heading??(e.side==='off'?90:-90)},offset:[0,0]});
 }
 const carrier=S.ents.S0,tackler=S.tackler;
 if(carrier&&tackler&&S.arrived!=null&&!S.koTD){
  if(!layer.contact){let heading=motion.get('S0')?.heading??-90,approach=headingOf(carrier.x-tackler.x,carrier.y-tackler.y);layer.contact={car:'S0',def:tackler.key,heading,approach,type:contactDirection(carrier,tackler,heading),stage:1}}
  layer.contact.stage=Math.min(16,1+Math.floor((S.t-S.arrived)*17));
 }else layer.contact=null;
}
function specialAction(S,e,r,m){
 const f=S.ball.flight,t=S.t,until=(f?.t0??1)-t,has=S.ball.holder===e.key,cycle=n=>Math.min(n-1,Math.floor(m.phase*n)),heading=m.heading,sp=m.speed,ct=layer.contact;
 if(ct&&(ct.car===e.key||ct.def===e.key)){const car=ct.car===e.key,stage=ct.stage<4?0:ct.stage<7?3:ct.stage<11?1:ct.stage<14?4:2;return {cat:'contact_'+(car?'car':'def'),stage,heading:car?ct.heading:ct.approach,contact:true}}
 if(e.key==='K'){
  if(S.phase==='presnap'||!f)return {cat:S.kind==='punt'?'puntkick':'fieldkick',stage:0,heading:90};
  if(until>.38&&S.kind==='ko'&&sp>.4)return {cat:'run',stage:cycle(6),heading};
  const stage=until>.38?0:until>.22?1:until>.065?2:until>-.10?3:until>-.24?4:until>-.44?5:null;
  if(stage!==null)return {cat:S.kind==='punt'?'puntkick':'fieldkick',stage,heading:90};
  return {cat:sp>.35?'jog':'idle',stage:sp>.35?cycle(4):0,heading};
 }
 if(e.key==='H')return {cat:'holder',stage:f&&t>=f.t0?1:0,heading:90};
 if(e.key==='C'&&S.kind!=='ko'&&(S.phase==='presnap'||t<.27))return {cat:'snapper',stage:0,heading:90};
 if(e.key==='S0'&&S.kind!=='fg'){
  if(has){if(S.koTD&&S.arrived!=null)return {cat:'celebrate2',stage:Math.min(3,Math.floor((t-S.arrived)*5)),heading:0};
   if(S.caughtAt!=null&&t-S.caughtAt<.24)return {cat:'catchrun',stage:Math.min(2,Math.floor((t-S.caughtAt)*12)),heading:sp>.35?heading:-90};
   return {cat:'carry',stage:cycle(6),heading}}
  if(f&&until<=0&&f.t0+f.T-t<.38)return {cat:'jumpcatch',stage:Math.min(2,Math.floor((.38-(f.t0+f.T-t))*8)),heading:-90};
 }
 if(S.phase==='done'||S.arrived!=null){return {cat:sp>.35?'jog':'idle',stage:sp>.35?cycle(4):0,heading}}
 const mark=e.mark&&S.ents[e.mark],marked=Object.values(S.ents).find(q=>q.mark===e.key&&Math.hypot(q.x-e.x,q.y-e.y)<1.6);
 const contact=mark&&Math.hypot(mark.x-e.x,mark.y-e.y)<1.65||marked&&e.held>S.t;
 if(contact)return {cat:'block',stage:cycle(4),heading:mark?headingOf(mark.x-e.x,mark.y-e.y):heading};
 if(S.kind!=='ko'&&f&&t<f.t0&&['OL','DL','LB'].includes(r.role)){
  const near=Object.values(S.ents).filter(q=>q.side!==e.side).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
  if(near&&Math.hypot(near.x-e.x,near.y-e.y)<2.3)return {cat:'block',stage:cycle(4),heading:headingOf(near.x-e.x,near.y-e.y)}
 }
 if(sp>.35)return {cat:sp>5?'run':'jog',stage:cycle(sp>5?6:4),heading};
 return {cat:S.phase==='presnap'?'ready':'idle',stage:0,heading:e.side==='off'?90:-90}
}
function actionFor(S,e,r,m){
 const has=S.ball.holder===e.key&&S.phase!=='presnap',ct=layer.contact,over=['tackle','fall','done'].includes(S.phase),sp=m.speed,fx=frame.fx||1;
 let cat='idle',stage=Math.floor(m.clock*.72+(e.key.charCodeAt(0)%3))%2,heading=m.heading;
 const cycle=n=>Math.min(n-1,Math.floor(m.phase*n));
 const contact=ct&&(ct.car===e.key||ct.def===e.key)&&!(m.stoodUp&&S.phase==='done'); /* (once he's up after the whistle, he stays up) */
 if(contact){
  // A tackle can begin on the exact catch tick. Keep the carrier's actual
  // airborne/extended catch for the impact beat, then go directly to a
  // low contact pose. Never stand him back up to start a generic tackle.
  const active=choreography.events.get(e.key),age=active?choreography.clock-active.at:99;
  if(ct.car===e.key&&active?.cat==='divecatch'&&age<.32)return {cat:'divecatch',stage:Math.min(2,Math.floor(age/.105)),heading:active.heading,event:true,contact:true};
  if(ct.car===e.key&&active?.cat==='jumpsecure'&&age<.17)return {cat:'jumpsecure',stage:age<.085?1:2,heading:active.heading,event:true,contact:true};
  const actor=ct.car===e.key?'car':'def';cat='contact_'+actor;stage=ct.stage<4?0:ct.stage<7?3:ct.stage<11?1:ct.stage<14?4:2;heading=actor==='car'?ct.heading:ct.approach;
  if(actor==='car'&&active?.cat==='divecatch'&&age<.65)stage=ct.stage>=14?2:4;
  if(actor==='car'&&ct.type!=='front')cat+='_'+ct.type;
  return {cat,stage,heading,contact:true};
 }
 const event=choreography.action(S,e,r,m);if(event&&(event.cat!=='carry'||e.down<=0))return event;
 // a receiver laying out for a ball just past his fingertips (play.js S.diveMiss): the layout, then he's on the turf
 if(S.diveMiss?.key===e.key&&e.down>0&&S.t-S.diveMiss.at<.42)return {cat:'divemiss',stage:Math.min(2,Math.floor((S.t-S.diveMiss.at)/.13)),heading:headingOf(S.diveMiss.x-e.x,S.diveMiss.y-e.y),event:true};
 if(e.down>0&&!(r.ground&&S.tackler?.key===e.key)){
  // a man knocked off his feet in the middle of a play (a missed dive, a stiff arm that put him on the turf): he
  // goes down through the fall, stays there, and gets up through the same frames the other way, timed so he's
  // upright just as the engine lets him run again; a stumble too short for all that keeps its two frames
  if(!m.downSpan||e.down>m.downLeft+.05){m.downSpan=e.down;m.downHeading=e.recoil==='layout'&&S.diveMiss?headingOf(S.diveMiss.x-e.x,S.diveMiss.y-e.y):e.recoil==='dive'?m.heading:r.q?.heading??heading}
  m.downLeft=e.down;const span=m.downSpan,el=span-e.down,rem=e.down;let stage=e.down>.24?2:1;
  if(span>=.6){const f=Math.min(.32,span*.3),rt=Math.min(.52,span*.42);stage=el<f&&e.recoil!=='layout'?DOWN_SEQ[Math.floor(el/f*4)]:rem<rt?DOWN_SEQ[Math.min(4,Math.floor(rem/rt*5))]:2}
  return {cat:'contact_'+(has?'car':'def'),stage,heading:m.downHeading,contact:true};
 }
 if(e.down<=0)m.downSpan=0;
 if(r.ground&&S.tackler?.key===e.key){return {cat:'contact_'+(has?'car':'def'),stage:e.down>.24||r.ground>10?2:1,heading:r.q?.heading??heading,contact:true}}
 if(S.phase==='presnap')return {cat:'ready',stage:0,heading:e.side==='off'?90:-90};
 // Only actual line assignments get extended contact arms. A clear blocker
 // never punches air, and releases go back to displacement-led gait.
 if(r.line&&!over){
  const l=r.line,trench=['OL','DL'].includes(r.role);
  if(l.contact){
   cat='block';stage=sp>.25?cycle(4):l.hand??0;heading=l.heading;
   if(trench&&l.mode==='strike'){cat='blockstrike';stage=Math.min(2,l.stage)}
   else if(trench&&['anchor','resist','rush','yield','split'].includes(l.mode)){cat='blockanchor';stage=sp>.20?Math.min(2,Math.floor((l.phase||0)*3/8)):(l.hand||0)%3}
   else if(trench&&['swim','spin'].includes(l.mode)){cat='blockrelease';stage=Math.min(2,l.stage)}
   return {cat,stage,heading};
  }
  if(trench&&['recover','shed'].includes(l.mode)&&sp<4.8)return {cat:'blockrelease',stage:Math.min(2,Math.floor((l.exit||0)/2)),heading:l.heading};
  if(!trench&&['recover','shed'].includes(l.mode))return {cat:sp>.35?'jog':'idle',stage:sp>.35?cycle(4):0,heading:m.heading};
 }
 if(r.special==='throw_follow'||/^qb_throw/.test(r.q?.targetPose||r.q?.pose||'')){cat='throw';stage=Math.min(3,Math.max(0,Math.floor(((r.clock-(r.throwVisualAt??r.clock))/.83)*4)));return {cat,stage,heading:r.throwHeading??heading}}
 // Reach envelopes only while genuinely arriving. Movement never gives
 // way to a full upright receive freeze; the event controller owns catches.
 if(r.special==='reach'&&sp<.65)return {cat:'receive',stage:S.ball.flight?.bullet?1:0,heading:r.q?.heading??heading};
 if(r.receive&&sp<.35&&has)return {cat:'receive',stage:3,heading:r.q?.heading??heading};
 if(e.key==='QB'&&has&&sp<2.5&&!over)return {cat:'pocket',stage:Math.floor(m.clock*2)%4,heading:90};
 if(has){if(sp>.35){cat='carry';stage=cycle(6)}else{cat='receive';stage=3}}
 else if(sp>.35){
  if(!over&&(/backpedal|pedal|shuffle|dropback/.test(r.q?.state||'')||e.key==='QB'&&e.mode==='dropback')&&sp<6){cat='back';stage=cycle(4);heading=r.q?.heading??heading}
  else{cat=sp>5?'run':'jog';stage=cycle(cat==='run'?6:4);if(cat==='run'&&r.read&&e.side==='off'&&['WR','TE'].includes(r.role)&&!over)cat='look'}
 }else if(!over&&r.line){cat='ready';stage=0;heading=r.line.heading}
 return {cat,stage,heading};
}
function drawFrame(ctx,c,dest){const [x,y,w,h]=dest;ctx.drawImage(c.atlas,c.x,c.y,c.w,c.h,x+c.ox*w/native.width,y+c.oy*h/native.height,c.w*w/native.width,c.h*h/native.height)}
// Sample actual displacement every paint, independently of the 30 Hz pose controller.
// Never restart a stride during an outside-foot plant or turn the hips to track a pass.
function routeStep(S,e,m,cam,profile){
 if(S.kind||S.phase!=='live'||!['X','SLOT','Z','TE','RB'].includes(e.key)||S.ball.holder===e.key){m.feet=null;return}
 const f=m.feet??={x:m.x,y:m.y,phase:m.phase,heading:m.heading,pace:0};
 const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy);f.x=e.x;f.y=e.y;
 if(d>0&&d<2){
  const speed=Math.hypot(e.vx,e.vy);
  const desired=headingOf(dx,dy);
  f.heading=wrapAngle(f.heading+wrapAngle(desired-f.heading)*(1-Math.exp(-d*10)));
  f.pace=speed;
  f.run=speed>=(f.run?2.65:3.1);
  // Convert the rig's stance travel to yards at the current player scale.
  const stride=supportDistance(f.run?1:.72,0,profile?.build)/DUTY*1.12*Math.sin(75*Math.PI/180)*3.3/1.76*(cam.man||1);
  f.phase=(f.phase+d/stride)%1;
 }
 if(m.speed<.2&&d===0&&Math.hypot(e.vx,e.vy)<.3)f.pace=0;
 return f;
}
// which way a V48A-V53 action is drawn: the line, the releases and the cues between snaps face the other team (each
// turns within its own motion); the carrier and the quarterback face where they're going
function trialFacing(g,e,m,S,heading){
 if(g==='53'||g==='52')return heading??m?.heading??(e.side==='off'?90:-90);
 return e.side==='off'?90:-90;
}
const DOWN_SEQ=[0,3,1,4,2],RISE_FAMILY={2:2,4:2,1:1,3:0,0:0}; /* (the contact frames in falling order: upright to flat; see finish.js) */
function player(ctx,cam,S,e,team,away){
 if(!frame||frame.S!==S||!team?.ab)return false;
 try{
  const r=layer.states.get(e.key),m=motion.get(e.key);if(!r||!m){metrics.legacy++;return false}
  const kit=away?'away':'home',who=resolve(team.ab,kit,e.p,r.role);if(!who){metrics.legacy++;return false}r.number=who.number;frame.fx=cam.fx||1;const skill=!S.kind&&S.phase!=="done"&&carrierMove(S,e);if(skill){const at=Math.max(S.skillMove?.at??-1,S.move?.at??-1);if(m.moveAt!==at){m.moveAt=at;m.moveHeading=m.heading}}let a=skill?{...skill,heading:m.moveHeading}:(!S.kind&&choreography.highlight(S,e,r))||m.act||(S.kind?specialAction(S,e,r,m):actionFor(S,e,r,m));
  const id45=id45of(team.ab,kit,e);
  /* V48A-V53 (src/trials): the actions he's likely to need this snap, drawn in the background before the snap */
  const plan45=!S.kind&&(S.phase==='presnap'||S.phase==='live'&&S.t<1)?trials.plan(e.key):null;
  /* (asked for every frame, so the cache keeps them as fresh as what's on screen now, in the facing they'll be drawn in) */
  if(plan45)for(const [g,n,i,pr] of plan45)motionRow45(id45,`trial:${g}:${n}:${i}:${trialRoleOf(g,n,i)}`,visualYaw(trialFacing(g,e,m,S)*(cam.fx||1)),{mode:'trial',count:TRIAL_COUNT[g],ball:g==='53'||g==='52',priority:pr??7,warm:true});
  const trial45=!S.kind?trials.get(e.key):null;
  const profile45=byId.get(id45),stepDt45=m.footAt45==null?1/60:Math.max(0,S.t-m.footAt45);
  let step45=m.step45;
  if(stepDt45>0){step45=m.step45=footwork45(S,e,m,stepDt45,cam.man||1,profile45?.build);m.footAt45=S.t}
  const bankId=[team.ab,kit,who.bid??e.p?.id].join('|'),routeId=(!S.kind&&S.phase==='live'&&e.side==='off')?bankId:null;
  const feet=routeStep(S,e,m,cam,byId.get(routeId));
  let route=false;
  if(feet&&feet.pace>.35&&!a.event&&!a.contact&&['run','look','jog','idle','ready','back'].includes(a.cat)){
   route=true;const run=feet.run,diag=Math.abs(Math.sin(feet.heading*Math.PI/90))>.56;
   a={cat:run?(a.cat==='look'&&!diag?'look':'run'):'jog',heading:feet.heading,stage:Math.floor(feet.phase*(run?6:4))%(run?6:4)};
  }
  const pair=frame.pair,actor=pair?.car===e.key?'car':pair?.def===e.key?'def':null;
  if(actor&&!m.stoodUp){
   // Use a single compass direction for both pre-baked bodies. The carrier
   // falls backward on a frontal hit and forward on a chase-down.
   const car=actor==='car',family=car&&pair.type!=='front'?'_'+pair.type:'';
   const st=pair.stage;
   // (after the whistle the get-up in finish.js drives the frame: he rises through the fall the other way, never
   // straight from flat on the turf to standing; a chase-down's own three frames take the same path back)
   const rise=S.phase==='done'&&m.act?.contact&&/^contact_/.test(m.act.cat)?m.act.stage:null;
   a={cat:'contact_'+actor+family,stage:rise!=null?(family?RISE_FAMILY[rise]??0:rise):family?(st<6?0:st<12?1:2):(st<4?0:st<7?3:st<11?1:st<14?4:2),heading:(car?pair.carrier:pair.direction)*frame.fx,contact:true};
   route=false;
  }
  const duel=!actor&&frame.trench?.get(e.key);
  if(duel){a={cat:duel.cat,heading:duel.heading,stage:duel.stage,event:true};route=false}
  const originalAction=a;
  if(globalThis.__traceDown&&(e.down>0||S.tackler===e||e.dove)){const q=globalThis.__traceDown;if(q.length<4000)q.push([Math.round(S.t*100)/100+'|'+Math.round(performance.now()),S.phase,e.key,+(e.down||0).toFixed(2),e.recoil||'',a.cat,a.stage,S.diveTackle?1:0,m.act?m.act.cat+':'+m.act.stage:'-',m.stoodUp?1:0,layer.contact?(layer.contact.stage|0):'x',+(m.downAge||0).toFixed(2)])}
  if(['catch45','approach45','break45'].includes(a.cat))a={...a,cat:a.fallback||'gather',stage:Math.min(a.fallback==='highpoint'?5:a.fallback==='present'?1:3,Math.floor(a.stage*.6))};
  let yaw=visualYaw(a.heading*frame.fx),hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage);
  if(a.scorer||a.cat==='signal'&&a.elapsed!=null){
   const id=[team.ab,kit,e.p.id].join('|'),dir=Math.sign(frame.fx);
   const choice=m[a.scorer?'scoreStyle':'downStyle']??=(()=>{
    const move=chooseMove(id,m.sig,!!a.scorer,dir);
    return {move,frames:moveCells(id,move,dir)};
   })();
   const move=choice.move;
   if(typeof move==='number'){
    const step=Math.floor(a.elapsed*m.sig.tempo*(a.scorer?7:13));
    hit=choice.frames?.[a.scorer?step%6:Math.min(5,step)]||hit;
    m.lift=0;
    metrics.lastCelebration=moveNames[move];
   }else if(a.scorer){
    const fresh=move==='bow'||move==='flex';
    if(fresh)m.lift=0;
    const stage=fresh?Math.min(4,Math.floor(a.elapsed*m.sig.tempo%1.15*5)):a.stage;
    hit=choose(team.ab,r.role,r.number,kit,move,yaw,stage)||hit;
   }
  }
  if(!S.kind&&S.phase==='presnap'&&e.key==='QB'){
   hit=stanceCell(team.ab,kit,who.bid,Math.sign(frame.fx),0)||hit;
   a={cat:'snapReady'};
  }else if(S.kind&&S.fair&&e.key==='S0'&&S.phase==='live'&&S.t>=S.fairAt){
   const f=S.ball.flight,remaining=f.t0+f.T-S.t;
   const index=S.landed?(S.t-S.caughtAt<.14?8:9):remaining<.24?7:1+Math.floor((S.t-S.fairAt)*10)%6;
   hit=stanceCell(team.ab,kit,who.bid,-Math.sign(frame.fx),index)||hit;
   a={cat:'fairCatch'};
  }else if(S.dived&&!S.tackler&&S.phase==='fall'&&S.ball.holder===e.key&&!S.result?.td){
   const t=S.t-S.endAt+(S.slid?.9:1.1),stage=t<.09?0:t<.18?3:t<.29?1:t<.42?4:2;
   const pose=S.slid?'contact_car':'contact_car_rear';
   hit=choose(team.ab,r.role,r.number,kit,pose,72*frame.fx,stage)||choose(team.ab,r.role,r.number,kit,'contact_car',72*frame.fx,stage)||hit;
   a={cat:S.slid?'slide':'dive'};
  }
  if(!S.kind){
   const name=detailAction(S,e,m);
   if(name&&!actor&&!duel){
    const cell=details.get([team.ab,kit,who.bid].join('|'))?.[name]?.[frame.fx>0?1:0];
    if(cell){hit=cell;a={cat:name,heading:90}}
   }
  }
  // There are no cross-family approximations. If coverage art is not needed
  // for this role, choose a matching locomotion cycle, never a static frame.
  if(!hit&&duel)hit=choose(team.ab,r.role,r.number,kit,'block',yaw,a.stage);
  if(!hit&&a.party){a={...a,cat:'jog',stage:Math.floor(m.clock*7)%4};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&a.cat.startsWith('block')&&S.kind){a={...a,cat:'block'};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&a.event){const has=S.ball.holder===e.key;a={...a,cat:has?'carry':m.speed>.35?'run':'ready',stage:Math.floor(m.phase*6),heading:m.heading};hit=choose(team.ab,r.role,r.number,kit,a.cat,visualYaw(a.heading*frame.fx),a.stage)}
  if(!hit&&a.cat.startsWith('contact_car_')){if(actor)yaw=visualYaw(pair.direction+180);a={...a,cat:'contact_car'};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&S.kind&&a.cat==='block'){a={...a,cat:m.speed>.35?'jog':'ready',stage:m.speed>.35?Math.floor(m.phase*4):0};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&S.kind&&a.cat==='jumpcatch'){a={...a,cat:'receive',stage:0};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&a.cat==='look'){a={...a,cat:'run'};hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  if(!hit&&a.cat==='back'){a={...a,cat:'jog',stage:Math.floor(m.phase*4),heading:m.heading};yaw=visualYaw(a.heading*frame.fx);hit=choose(team.ab,r.role,r.number,kit,a.cat,yaw,a.stage)}
  let advanced45=null;
  if(duel){
   if(duel.cell){hit={c:duel.cell,yaw};metrics.rushDetail48=(metrics.rushDetail48||0)+1}
   const k=duel.j<4?'passSet':duel.j<7?'punch':duel.j<11?'handFight':duel.stopped?'stonewall':duel.j<20?duel.kind:'release';
   const counts=metrics.rush48??={};counts[k]=(counts[k]||0)+1;
  }else if(!S.kind||actor){
   if(['catch45','approach45','break45'].includes(originalAction.cat)){
    const q=originalAction,clip=q.cat+':'+q.variant,options={mode:'event',side:q.handSide,priority:14,plan:q.plan,fx:frame.fx};
    advanced45=motionCell45(id45,clip,visualYaw((q.plan?.heading??q.heading)*frame.fx),q.stage,options);
    if(advanced45){hit={c:advanced45,yaw:visualYaw(q.heading*frame.fx)};a=q;route=false}
   }else if(trial45&&!a.contact&&!a.event&&!skill&&/^(ready|snapReady|idle|pocket|readLeft|readRight|brace|drift|back|run|jog|carry|block|look|cheer)$/.test(a.cat)&&!(a.cat==='cheer'&&trial45.group!=='48A')&&!(trial45.group==='48A'&&m.speed>.6)){
    const g=trial45.group,count=TRIAL_COUNT[g],th=trial45.heading??trialFacing(g,e,m,S,a.heading),view=visualYaw(th*frame.fx),clip45=`trial:${g}:${trial45.name}:${trial45.i}:${trial45.role}`;
    const row=motionRow45(id45,clip45,view,{mode:'trial',count,ball:g==='53'||g==='52',priority:10,partial:true}),cell=row?.next===count?row.frames[Math.min(count-1,Math.floor(trial45.u*count))]:null;
    if(!cell)trials.wait(e.key,row?row.next/count:-1);
    else{trials.shown(e.key);hit={c:cell,yaw:view};a={cat:'trial45',heading:th};route=false;const tc=metrics.trial45??={};tc[g+':'+trial45.name]=(tc[g+':'+trial45.name]||0)+1;metrics.trialLast=e.key+'|'+g+':'+trial45.name+'|'+trial45.u.toFixed(2)}
   }else if(actor&&a.contact&&pair.cells){
    advanced45=pair.cells[actor];hit={c:advanced45,yaw:pair.yaw};route=false;
   }else if(step45&&['run','jog','carry','idle','ready'].includes(a.cat)&&!a.event&&!skill&&!r.line?.contact&&!/pedal|shuffle|dropback/.test(r.q?.state||'')){
    /* (the plants and brakes for anyone; the continuous V45 run cycle for the man with the ball and the man you play: the
       rest keep the distance-paced V40 strides, so the raster workers keep up and the cache never churns) */
    const focus45=/^(routecut|brakestep)/.test(step45.clip)||step45.has||e.key===S.userRoute||e.key===S.userDef;
    if(focus45&&(step45.speed>.22||step45.clip.startsWith('brakestep'))){
     advanced45=motionCell45(id45,step45.clip,visualYaw(step45.heading*frame.fx),step45.stage,{count:step45.count,ball:step45.has,priority:step45.has?11:e.side==='off'?6:3});
     if(advanced45){hit={c:advanced45,yaw:visualYaw(step45.heading*frame.fx)};a={cat:step45.clip.startsWith('routecut')?'plant45':step45.clip.startsWith('brake')?'brake45':step45.clip.startsWith('runaccel')?'accelerate45':step45.has?'carry45':'run45',heading:step45.heading};route=false}
    }
   }
  }
  if(!hit){metrics.missingIdentity++;const key=[r.role,r.number,kit,a.cat].join('|');metrics.missingKeys[key]=(metrics.missingKeys[key]||0)+1;metrics.legacy++;return false}
  const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale);
  // Pair spacing is solved in actual world space by the existing contact
  // controller. Only the drawing anchor is corrected; native physics and ball
  // spot remain untouched. Grounded frames already have floor collision.
  let off=feet&&['jog','look','run'].includes(a.cat)?[0,0]:r.offset||[0,0];
  if(a.cat==='dive'||a.cat==='slide'){
   const progress=clamp(1-(S.endAt-S.t-(S.slid?.9:1.1)+.4)/.4,0,1);
   off=[-(S.slid?.4:1.5)*(1-progress)**2,0];
  }
  if(advanced45&&step45&&['plant45','brake45','accelerate45','run45','carry45'].includes(a.cat))off=plantOffset45(step45.state,advanced45,e,a.heading,3.3/1.76*(cam.man||1));
  const ct=layer.contact;
  if(duel)off=duel.offset;
  let pairedPoint=null;
  if(actor&&!m.stoodUp){
   const carrier=S.ents[ct.car],origin=cam.toScreen(carrier.x,carrier.y);
   const delta=advanced45?.contactOffset?projectContact(advanced45.contactOffset,pair.yaw,sc*native.scale):pair.offset[actor].map(v=>v*sc*native.scale);
   pairedPoint=[origin[0]+delta[0],origin[1]+delta[1]];
  }
  if(advanced45&&['catch45','approach45'].includes(a.cat)&&step45)off=plantOffset45(step45.state,advanced45,e,a.heading,3.3/1.76*(cam.man||1));
  const walk=m.shift||[0,0],p=pairedPoint||cam.toScreen(e.x+off[0]+walk[0],e.y+off[1]+walk[1]);ctx.imageSmoothingEnabled=false;
  // the in-between strides for the others whose legs the eye follows: the ball carrier (on his own stride clock)
  // and the coverage men chasing, dropping and backpedalling, side-on (where the legs show)
  const busy=!S.kind&&['live','carry'].includes(S.phase)&&!a.event&&!a.contact&&m.speed>.35&&strideFamily(a.cat)&&(S.ball.holder===e.key||['DB','LB'].includes(r.role))&&(a.cat==='back'||Math.abs(hit.yaw)>45);
  const sample=route&&(a.cat==='back'||Math.abs(hit.yaw)>45)?strideCell(routeId,a.cat,hit.yaw,feet.phase,hit.c,metrics):busy?strideCell(bankId,a.cat,hit.yaw,m.phase,hit.c,metrics,a.cat==='carry'?6:e.side==='def'?3:2):hit.c;
  const cell=litCell(sample,e,p,a.cat,(a.heading??m.heading)*frame.fx);
  const bob=a.cat==='ready'&&['WR','RB','TE','DB'].includes(r.role)?Math.sin(m.clock*3.6*m.sig.tempo+6*m.sig.beat)*m.sig.energy*.042:a.cat==='snapReady'?Math.sin(m.clock*4*m.sig.tempo)*.032*m.sig.energy:0;
  drawFrame(ctx,cell,[Math.round(p[0]-native.anchorX*sc),Math.round(p[1]-native.anchorY*sc-((m.lift||0)+bob)*cam.s),Math.round(native.width*sc),Math.round(native.height*sc)]);
  if(advanced45)metrics.motion45Frames=(metrics.motion45Frames||0)+1;
  if(globalThis.__audit){const q=globalThis.__audit,k=(a.variant?a.cat+':'+a.variant:a.cat)+(advanced45?'*':'');q[k]=(q[k]||0)+1}
  metrics.exact++;metrics.actionCounts[a.cat]=(metrics.actionCounts[a.cat]||0)+1;
  if(m.speed>.5){metrics.movingFrames++;if(a.cat==='idle'||a.cat==='ready')metrics.staticMoving++}
  if(a.contact){if(actor&&advanced45)metrics.linkedTackleFrames=(metrics.linkedTackleFrames||0)+1;metrics.contactFrames++;if(layer.contact)metrics.pairedActorFrames++}
  if(a.cat.startsWith('block'))metrics.blockFrames++;
  if(['catch45','approach45','trailpick','pluck','layout','gather','highpoint','present'].includes(a.cat)||a.cat==='receive'||a.cat==='catchrun'||a.cat==='jumpsecure'||a.cat==='divecatch')metrics.receiveFrames++;
  if(['trailpick','catchrun','gather','highpoint'].includes(a.cat))metrics.catchTransitions++;if(['pluck','highpoint','challenge'].includes(a.cat)||a.cat.startsWith('jump'))metrics.aerialFrames++;if(a.cat.startsWith('celebrate')||['cheer','signal','belt','bow','flex'].includes(a.cat))metrics.celebrationFrames++;if(a.cat==='breakup'||a.cat==='break45')metrics.breakupFrames++;if(a.cat==='layout'||a.cat.startsWith('dive'))metrics.diveFrames++;
  if(['tackle','fall','done'].includes(S.phase))metrics.postplayFrames++;
  return true;
 }catch(e){logError(e);metrics.legacy++;return false}
}
function sideline(ctx,cam,team,away,it,near){
 if(!enabled||!loaded||it.shared||!team?.ab)return false;
 if(drawScenePerson(ctx,cam,team,away,it.name,it.x,it.y,it.face,it.scale)){metrics.sideHybrid++;return true}
 try{const d=sidelineDescriptor(it,near,away,cam.fx||1);if(!d)return false;d.team=team.ab;let c=layer.cache.get(team.ab+'|'+descriptorKey(d));
 if(!c){const list=sideRows.get([team.ab,d.kit,d.pose,d.build,d.skin].join('|'))||[];const v=list.reduce((best,x)=>!best||angle(x.d.yaw,d.yaw)<angle(best.d.yaw,d.yaw)?x:best,null);c=v?.c}
 if(!c){const list=[...sideRows.values()].flat().filter(x=>x.d.team===team.ab&&x.d.kit===d.kit&&x.d.pose===d.pose&&x.d.build===d.build);const v=list.reduce((best,x)=>!best||angle(x.d.yaw,d.yaw)<angle(best.d.yaw,d.yaw)?x:best,null);c=v?.c}
 if(!c){metrics.sideLegacy++;return false}const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale)*it.scale*(d.pose==='seat'?1:d.build==='power'?1.055:d.build==='lean'?.985:1),[sx,sy]=cam.toScreen(it.x,it.y);
 drawFrame(ctx,c,[Math.round(sx-native.anchorX*sc),Math.round(sy-native.anchorY*sc),Math.round(native.width*sc),Math.round(native.height*sc)]);metrics.sideHybrid++;return true
 }catch(e){logError(e);return false}
}
async function prepareEntrance(team,kit,pid){
 const p=byId.get([team,kit,pid].join('|'));
 if(!p||p.rear||kit!=='home'||rows.has([team,p.role,p.bankNumber,kit,'rear'].join('|')))return;
 try{p.rear=await image((import.meta.env?.BASE_URL??"/")+"qa/entrance/"+pid+".webp?v=30")}catch{ /* Retain the regular stride when offline. */ }
}
function entranceActor(ctx,cut){
 /* his own baked frames, or (every teammate and opponent around him) the bank figure the roster resolver picks, as on the field */
 let p=byId.get([cut.team,cut.kit,cut.pid].join('|'));
 if(!p&&cut.p){const who=resolve(cut.team,cut.kit,cut.p,layer?.states?.get(cut.key)?.role);if(who)p={role:who.role,number:who.number}}
 if(!p){metrics.entranceMissing=(metrics.entranceMissing||0)+1;return false}
 if(cut.rearRun){
  if(p.rear){paintRear(ctx,p.rear,cut);return true}
  const rear=choose(cut.team,p.role,p.bankNumber??p.number,cut.kit,'rear',180,Math.round(cut.phase*24)%24);
  if(rear){const sc=cut.height/(1.76*native.scale);drawFrame(ctx,rear.c,[cut.footX-native.anchorX*sc,cut.footY-native.anchorY*sc,native.width*sc,native.height*sc]);return true}
 }
 const hit=choose(cut.team,p.role,p.bankNumber??p.number,cut.kit,cut.pose||'run',cut.yaw,Math.floor(cut.phase*(cut.pose==="jog"?4:6)));if(!hit)return false;
 const sc=cut.height/(1.76*native.scale);drawFrame(ctx,hit.c,[cut.footX-native.anchorX*sc,cut.footY-native.anchorY*sc,native.width*sc,native.height*sc]);return true;
}
export const hybrid={stageCast,prepareCareer,prewarmCareer,prepareEntrance,entranceActor,canEnter:(team,kit,pid)=>enabled&&loaded&&byId.has([team,kit,pid].join('|')),scenePerson:(...args)=>enabled&&loaded&&drawScenePerson(...args),snapBall:S=>frame?.S===S?frame.snap:null,kickAge:S=>S&&frame?.S===S&&S.kind==='fg'?motion.get('K')?.exit?.age:0,shift:(S,e)=>frame?.S===S?motion.get(e.key)?.shift:null,init,addCustom,begin,player,sideline,hasTeam:(team,away)=>enabled&&loaded&&activeKits.has(team?.ab+'|'+(away?'away':'home')),attach:g=>{resetBags();resetLight();game=g;layer.reset();motion.clear();choreography.reset();frame=null;lastState=null;lastTime=null;lastMode='';lastVisualAt=0},set(v){enabled=v;frame=null},get enabled(){return enabled},bankCats:()=>{const s={};for(const k of rows.keys()){const [,role,,,cat]=k.split('|');(s[cat]??=new Set()).add(role)}return Object.fromEntries(Object.entries(s).map(([c,r])=>[c,[...r].join(' ')]))},metrics:()=>({...metrics,trialStarts:{...trials.started},trialDropped:{...trials.dropped},trialUnseen:{...trials.unseen},trialWhy:{...trials.why},...strideStats(),...motionStats45(),...scenePeopleMetrics(),actionCounts:{...metrics.actionCounts},missingKeys:{...metrics.missingKeys},decodedMiB:+metrics.decodedMiB.toFixed(2),dynamicFrames:0,pending:0,lastStatus,estimatedDynamicMiB:0})};
globalThis.__hybridPaint=hybrid;

function contactProfiles45(car,def,view,teams){
 const profile=e=>{const t=e.side==='off'?teams.user:teams.opp,kit=(t.isAway??(e.side==='off'?teams.userAway:!teams.userAway))?'away':'home';return {...byId.get(id45of(t.ab,kit,e)),team:t.ab,kit}};
 return {carrier:profile(car),defender:profile(def),kind:view.type,angle:view.angle};
}

// Resolve both rows once per paint. Neither actor can change rigs alone.
function pair47(S,ct,teams,fx,priority){
 const c=S.ents[ct.car],d=S.ents[ct.def];if(!c||!d)return null;
 const v=tackleView(ct,fx),view=visualYaw(ct.heading*fx);
 const profiles=contactProfiles45(c,d,v,teams);
 const cells={};let yaw=view;
 for(const actor of ['car','def']){
  const p=actor==='car'?profiles.carrier:profiles.defender;
  if(!p.id||ct.usePair47===false)continue;
  const row=motionRow45([p.team,p.kit,p.id].join('|'),'contact45',view,{mode:'ground',count:16,actor,kind:v.type,ball:actor==='car',contact:{...profiles,actor},priority});
  if(row){cells[actor]=row.frames[ct.stage-1];yaw=row.d.yaw}
 }
 if(priority===10)return null;
 // Lock the chosen representation before either body tips over.
 if(ct.usePair47==null&&ct.stage>=6)ct.usePair47=!!(cells.car&&cells.def);
 const ph=tacklePhases(clamp((ct.stage-1)/15,0,1)),spill=.065*ph.impact+.09*ph.drive+.31*ph.carFall;
 const gap=.88-.15*ph.impact-.095*ph.drive-.13*ph.carFall-.055*ph.defFall;
 const flank=(v.type==='sideleft'?-1:1)*(.11*ph.drive+.18*ph.defFall);
 const offset={car:projectContact([0,spill],v.direction,1),def:projectContact([flank,spill-gap],v.direction,1)};
 return {...ct,...v,yaw,offset,cells:ct.usePair47!==false&&cells.car&&cells.def?cells:null};
}
