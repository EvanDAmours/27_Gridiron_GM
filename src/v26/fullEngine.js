import {runnerMoveRig,runnerMoveCounts} from './runnerMoves.js';
import {sample as sampleTrial} from '../trials/poses.js';
import {eventRig} from './eventRig.js';
import {specialTeamsRig} from './specialTeamsRig.js';
import {rosterAppearance} from './rosterAppearance.js';
import {solveContactPair,renderContactPair,renderContactActor45,buildSoloGround,lookFor} from './groundContact.js';
import {trackingRig} from './ballTracking.js';
import {contactDirection,contactFrame} from './tackleMotion.js';
import {liveIndex} from './liveActions.js';
// Full 22-player experimental rendering layer. Gameplay data remains read-only.
import {EngineCBLayer} from './engineAdapter.js';
import {FluidLocomotionController,headingOf,visualYaw,wrapAngle,PlantLock} from './locomotion.js';
import {rig,deg,add,norm,twoBone,parseBlendPose,isPose} from './rig.js';
import {footContactPoint} from './footRig.js';
import {buildPlayer,toCanvas} from './player.js';
import {renderMesh} from './raster.js';
import {lineAssignments,lineStep,lineRig} from './linePlay.js';
import {sidelineDescriptor,renderSideline} from './sideline.js';
import {ManualAtlas} from './manualAtlas.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const index=(x,n)=>1+Math.min(n-1,Math.floor(clamp(x)*n));
const roles=e=>e.key==='QB'?'QB':e.key==='RB'?'RB':e.key==='TE'?'TE':/^(LT|LG|C|RG|RT)$/.test(e.key)?'OL':/^DL/.test(e.key)?'DL':/^LB/.test(e.key)?'LB':/^(CB|S\d)/.test(e.key)?'DB':'WR';
const buildFor=(e,role)=>{const b=e.p?.appearance?.build??e.p?.cardAppearance?.build;return ['lean','balanced','power'].includes(b)?b:role==='OL'||e.key==='DL2'?'power':['WR','DB'].includes(role)?'lean':'balanced'};

export const native={width:144,height:136,scale:44,anchorX:72,anchorY:108,elevation:13,hybridField:true};
// Trimmed-atlas coordinates retain the original full frame's anchor and
// scale. Legacy regular atlas entries still work, as do dynamic canvases.
function drawFrame(ctx,c,dest){
 if(!c.atlas){ctx.drawImage(c,...dest);return}
 if(c.w==null){ctx.drawImage(c.atlas,c.x,c.y,native.width,native.height,...dest);return}
 const [x,y,w,h]=dest,sx=w/native.width,sy=h/native.height;
 ctx.drawImage(c.atlas,c.x,c.y,c.w,c.h,x+c.ox*sx,y+c.oy*sy,c.w*sx,c.h*sy);
}
const normalizePose=(pose,depth=0)=>{
 const blend=parseBlendPose(pose);
 if(blend){if(depth>=1)return normalizePose(blend.to,depth+1);const from=normalizePose(blend.from,depth+1),to=normalizePose(blend.to,depth+1),s=Math.round(blend.step/2)*2;return s<=0?from:s>=6?to:'blend'+s+'('+from+','+to+')'}
 // Subtle breathing and 12 distinct running poses still exceed original 6-frame art.
 let m=/^(runhuman(?:_ball)?|runjog(?:_ball)?|runaccel(?:_ball)?|runsprint(?:_ball)?)_(\d+)$/.exec(pose);
 if(m)return m[1]+'_'+(1+2*Math.floor((+m[2]-1)/2));
 m=/^(ready_\w+|cb_ready|idle|hold|pocket|engage)_(\d+)$/.exec(pose);if(m)return m[1]+'_'+(1+2*Math.floor((+m[2]-1)/2));
 return pose;
};
export function descriptorKey(d){return JSON.stringify(d)}
// A rotated full 3D mesh, not a rotated flattened sprite. Establish a new
// ground plane from the actual lowest geometry so the fallen body stays on turf.
function rollMesh(mesh,p,angle,roll){
 if(!angle&&!roll)return;
 const a=deg(angle),b=deg(roll),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const rot=([x,y,z])=>{const yy=y*ca+z*sa,zz=-y*sa+z*ca;return [x*cb+zz*sb,yy,-x*sb+zz*cb]};
 const verts=new Set();for(const t of mesh.tris){verts.add(t.a);verts.add(t.b);verts.add(t.c)}
 const pivot=p.hip;let low=Infinity;for(const v of verts){v.p=rot([v.p[0]-pivot[0],v.p[1]-pivot[1],v.p[2]-pivot[2]]);v.n=rot(v.n);low=Math.min(low,v.p[2])}
 for(const v of verts)v.p[2]+=-low+.018;
}
// V48A-V53 presentation actions (src/trials): the sampled rig for one actor at one moment, built in his own look and
// uniform. Preview staging (x/y) is ignored: the live simulation places him. Pitch and roll turn the mesh about the
// hip, then he's set back on the ground (or lifted by the sampled z).
function renderTrial(d){
 const t=d.trial,role=t.role||d.role,s=sampleTrial(t.group,t.name,t.u,t.i,role);let p=s.p;
 /* (the preview turns a partner round to face the first actor; live, each man is already drawn facing his partner
    or his path, so only the turning within the action is kept) */
 const s0=t.u?sampleTrial(t.group,t.name,0,t.i,role):s,base=Math.round((s0.yaw||0)/180)*180;
 if(!d.ball&&t.group!=='53')p={...p,ball:null};
 const opts={...native,team:d.team||'NYG',kit:d.kit,pose:p.name,yaw:(d.yaw||0)+((s.yaw||0)-base),rigOverride:p};
 const {mesh}=buildPlayer(lookFor(d),opts);
 if(s.pitch||s.roll||s.z){
  rollMesh(mesh,p,s.pitch||0,s.roll||0);
  const points=new Set();for(const tr of mesh.tris)for(const v of [tr.a,tr.b,tr.c])points.add(v.p);
  let low=Infinity;for(const q of points)low=Math.min(low,q[2]);
  for(const q of points)q[2]+=.014-low+Math.max(0,s.z||0);
 }
 return renderMesh(mesh,opts);
}
export function renderDescriptor(d){
 if(d.trial)return renderTrial(d);
 if(d.contact45)return renderContactActor45(d,native);
 if(d.side)return renderSideline(d,native);
 if(d.pair)return renderContactPair(d,native);
 if(d.event){
  const {p,lift,pitch,roll,grounded,viewYaw}=runnerMoveCounts[d.event]?runnerMoveRig(d):['longsnap','placement','placekick','fieldkick','puntkick','holder','snapper'].includes(d.event)?specialTeamsRig(d):eventRig(d),opts={...native,team:d.team||'NYG',kit:d.kit,pose:p.name,yaw:viewYaw??(d.event==='pluck'&&d.yaw<0?-101:d.yaw),rigOverride:p};
  const {mesh}=buildPlayer(lookFor(d),opts);rollMesh(mesh,p,pitch,roll);
  if(grounded||lift){
   // End caps and side walls use different normals at the same position.
   // Translate each underlying position only once.
   const points=new Set();
   for(const t of mesh.tris)for(const v of [t.a,t.b,t.c])points.add(v.p);
   let low=Infinity;
   if(grounded)for(const point of points)low=Math.min(low,point[2]);
   const dz=(grounded?.018-low:0)+(lift||0);
   for(const point of points)point[2]+=dz;
  }
  return renderMesh(mesh,opts);
 }
 if(d.ground)return renderMesh(buildSoloGround(d),{...native,yaw:d.yaw});
 let p=d.line?lineRig(d):rig(d.pose,d.build,{role:d.role});p={...p,headTurn:clamp(p.headTurn*.48+d.head,-58,58)};
 if(d.look||d.press||d.read)p=trackingRig(p,d);
 if(d.receive)p.receive=d.receive;
 if(!d.ball)p.ball=null;
 else if(!p.ball){p.ball={center:add(p.arms[0].hand,[-.025,.025,.035]),axis:norm([-.12,.85,.34])};p.ballGrip='right'}
 if(d.special==='swat'){let arm={...p.arms[0]},[elbow,hand]=twoBone(arm.shoulder,add(arm.shoulder,[-.05,.19,.52]),.315,.275,[-1,.2,.1]);p.arms=[{...arm,elbow,hand,open:true,relaxed:false},p.arms[1]]}
 const appearance=lookFor(d);
 const opts={...native,team:d.team||'NYG',kit:d.kit,pose:d.pose,yaw:d.yaw,rigOverride:p};
 const {mesh}=buildPlayer(appearance,opts);
 rollMesh(mesh,p,d.pitch,d.roll);
 return renderMesh(mesh,opts);
}
export class FullEngineLayer extends EngineCBLayer {
 constructor(opts={}){super(opts);this.metrics={...this.metrics,counts:{},contacts:0,frames:0,maxMissing:0,lineFrames:0,lineContacts:0,comboFrames:0,releaseFrames:0,sideDraws:0,sideMissing:0,lineModes:{},sideBuilds:{}};this.shadowCache=new Map();this.drawShadow=this.drawShadow.bind(this);this.draw=this.draw.bind(this);this.drawSideline=this.drawSideline.bind(this)}
 step(S,dt){
  if(this.current!==S){this.contact=null;this.prevSnapshot=null;this.motionClock=0}
  super.step(S,dt);this.motionClock+=dt;const all=Object.values(S.ents),pairs=lineAssignments(S);let i=0;
  const incoming=S.ball.flight, arrival=incoming&&!incoming.kick&&incoming.t0+incoming.T-S.t<.27;
  const nearPick=arrival?Object.values(S.ents).filter(e=>e.side==='def'&&e.down<=0).sort((a,b)=>dist(a,incoming.to)-dist(b,incoming.to))[0]:null;
  const over=['tackle','fall','done'].includes(S.phase),carrier=S.ents[S.ball.holder],tackler=S.wrap?.d||(over?S.tackler:null);
  if(tackler&&carrier&&tackler!==carrier){
   if(!this.contact||this.contact.def!==tackler.key||this.contact.car!==carrier.key){
    const a=this.prevSnapshot?.[carrier.key]||carrier,b=this.prevSnapshot?.[tackler.key]||tackler,heading=Math.hypot(a.vx||0,a.vy||0)>.6?headingOf(a.vx,a.vy):this.states.get(carrier.key)?.q?.heading??90;
    const approach=headingOf(a.x-b.x,a.y-b.y),sack=!!S.impact?.sack,type=sack?'front':contactDirection(a,b,heading);
    this.contact={type,def:tackler.key,car:carrier.key,heading:sack?wrapAngle(approach+180):heading,approach,at:this.motionClock,finish:null,stage:1,sack};
    this.metrics.directionalContacts??={};const key=roles(tackler)+' '+type;this.metrics.directionalContacts[key]=(this.metrics.directionalContacts[key]||0)+1;
   }
   if(over&&this.contact.finish==null){this.contact.finish=this.motionClock;this.contact.finishStage=this.contact.stage}
   const ct=this.contact;ct.stage=ct.finish==null?Math.min(6,1+Math.floor((this.motionClock-ct.at)*18)):Math.min(16,ct.finishStage+Math.floor((this.motionClock-ct.finish)*20));
   // Keep both bodies at their final grounded hold until the next snap.
  }else if(!over)this.contact=null;
  const contact=this.contact;
  for(const e of all){
   const role=roles(e),build=buildFor(e,role),cb=e.side==='def'&&/^CB/.test(e.key),sp=Math.hypot(e.vx||0,e.vy||0),has=S.ball.holder===e.key&&S.phase!=='presnap',f=S.ball.flight,face=e.side==='off'?90:-90;
   let r=this.states.get(e.key);if(!r){r={ctrl:new FluidLocomotionController({role,id:i,heading:face,build,worldToModel:.50}),lock:new PlantLock(),offset:[0,0]};this.states.set(e.key,r)}
   const appearance=rosterAppearance(e.p,role);i++;Object.assign(r,{role,build,skin:appearance.skinTone,appearance,has,number:Number.isInteger(e.p?.num)?e.p.num:null});let q=r.q;r.clock=(r.clock||0)+dt;
   const near=all.filter(x=>x.side!==e.side).sort((a,b)=>dist(a,e)-dist(b,e))[0],nearD=near?dist(near,e):99;
   const engaged=e.mode==='block'||e.mode==='protect'||e.mode==='rush'&&nearD<2.6;
   const over=['tackle','fall','done'].includes(S.phase);
   if(over){if(r.overAt==null)r.overAt=r.clock}else r.overAt=null;
   const since=over?r.clock-r.overAt:0,catchAge=S.catchAt!=null?S.t-S.catchAt:99,throwAge=S.thrownAt?S.t-S.thrownAt:99;
   const target=f&&!f.kick&&e.side==='off'&&f.target===e.key;
   const pickTarget=nearPick===e&&dist(e,incoming.to)<2.15;
   if(target||pickTarget)r.receiveKind=f.bullet?'chest':'high';
   const receiveAt=has?(e.side==='def'?S.pickAt:S.catchAt!=null?S.catchAt:e.key==='RB'?S.handAt:null):null;
   const receiveAge=receiveAt==null?99:S.t-receiveAt;
   const receiveKind=e.side==='off'&&S.catchAt==null&&e.key==='RB'?'exchange':r.receiveKind||'chest';
   const receiving=has&&role!=='QB'&&receiveAge>=0&&receiveAge<.42&&!over&&!contact;
   let action='live',actionPose=null,headingOverride=null,pitch=0,roll=0,special='',head=0,poseBall=has;
   if(S.phase==='presnap'){
    action='ready';headingOverride=face;
    if(role==='QB'||role==='WR')actionPose=(role==='QB'?'qb':'wr')+'_presnap_'+(1+Math.floor((r.clock*.42+i*.17)%1*12));
   }
   else if(contact&&(e.key===contact.def||e.key===contact.car)){
    const def=e.key===contact.def,wrap=contact.finish==null,age=this.motionClock-(wrap?contact.at:contact.finish),frame=contactFrame(contact,def?'def':'car',age,wrap);
    actionPose=frame.pose;pitch=0;roll=0;headingOverride=def?contact.approach:contact.heading;special=def?'directional_tackle':'directional_fall';
   }
   else if(over&&S.tackler===e){actionPose='block_engaged';headingOverride=has?face:S.ents[S.ball.holder]?headingOf(S.ents[S.ball.holder].x-e.x,S.ents[S.ball.holder].y-e.y):r.q?.heading??face;pitch=since<.18?Math.round(clamp(since/.18)*3)*18:76;special='tackle';}
   else if(over&&has&&!S.result?.td){actionPose='catch_secure';pitch=-Math.round(clamp(since/.38)*4)*21;roll=since>.18?18:0;special='fall';}
   else if(e.down>0){actionPose='block_engaged';pitch=e.down>.30?78:Math.round(clamp(e.down/.30)*4)*18;special='down';}
   else if(S.wrap?.d===e){actionPose='block_engaged';pitch=18;special='wrap';headingOverride=S.ents[S.ball.holder]?headingOf(S.ents[S.ball.holder].x-e.x,S.ents[S.ball.holder].y-e.y):face;}
   else if(S.breakup?.key===e.key&&S.t-S.breakup.at<.4){actionPose='catch_high';special='swat';}
   else if(e.key==='QB'&&S.phase!=='presnap'){
    const rb=S.ents.RB;
    if(S.handAt!=null&&r.handVisualAt==null)r.handVisualAt=r.clock;
    if(S.thrownAt&&r.throwVisualAt==null)r.throwVisualAt=r.clock;
    const handAge=r.handVisualAt!=null?r.clock-r.handVisualAt:99,visualThrowAge=r.throwVisualAt!=null?r.clock-r.throwVisualAt:99,track=f&&!f.kick?f.to:S.ents[S.ball.holder]||null;
    const mixHeading=(to,amount)=>90+wrapAngle(to-90)*amount;
    if(e.mode==='handoff'&&has){
     const u=clamp(S.t/Math.max(.2,Math.min(.65,S.handoffAt||.65)));
     actionPose='qb_exchange_'+liveIndex(u,10);
     r.exchangeHeading=mixHeading(headingOf(rb.x-e.x,rb.y-e.y),.8*clamp(u*2));
     headingOverride=r.exchangeHeading;special='exchange';
    }else if(handAge<.67&&!has){
     actionPose='qb_recover_'+liveIndex(handAge/.67,12);
     headingOverride=90+wrapAngle((r.exchangeHeading??90)-90)*(1-clamp(handAge/.67));special='handoff_recovery';
    }else if(visualThrowAge<.83&&!has){
     // Release is timed from the authoritative throw event, not an arbitrary idle frame.
     actionPose='qb_throw_'+(5+Math.min(13,Math.floor(clamp(visualThrowAge/.83)*14)));
     if(r.throwHeading==null)r.throwHeading=f?headingOf(f.to.x-e.x,f.to.y-e.y):r.q?.heading??90;
     headingOverride=r.throwHeading;special='throw_follow';
    }else if(has&&this.hint&&S.t>=this.hint.at-.20&&S.t<this.hint.at+.05){
     actionPose='passload_'+index((S.t-this.hint.at+.20)/.20,5);headingOverride=headingOf(this.hint.x-e.x,this.hint.y-e.y);
    }else if(has&&e.mode==='dropback'){action='dropback';headingOverride=90}
    else if(has&&(e.mode==='set'||sp<2.1)){action='pocket';headingOverride=90}
    else if(!has&&sp<.6){
     actionPose='qb_scan_'+(1+Math.floor((r.clock*.36)%1*12));
     headingOverride=r.throwHeading??90;special='qb_watch';
     if(track)head=clamp(-wrapAngle(headingOf(track.x-e.x,track.y-e.y)-headingOverride),-45,45);
    }
   }
   else if((target||pickTarget)&&f.t0+f.T-S.t<.25){actionPose=f.bullet?'catch_chest':'catch_high';headingOverride=headingOf(S.ball.x-e.x,S.ball.y-e.y);poseBall=false;special='reach'}
   else if(receiving){special='secure';}
   else if(over&&has&&S.result?.td){actionPose=since<.35?'hold_1':'td_dance_1';poseBall=since<.35;special='celebrate'}
   else if(over&&role==='WR'&&sp<.6){actionPose='wr_watch_'+(1+Math.floor((r.clock*.34+i*.17)%1*12));special='postplay_watch';}
   else if(pairs.has(e.key)||e.side==='off'&&S.call?.startsWith('pass')&&['block','protect'].includes(e.mode)&&sp<3.6){action='block';headingOverride=pairs.get(e.key)?.heading??face}
   else if(!cb&&e.side==='def'&&['DB','LB'].includes(role)&&e.mode==='cover'&&S.ball.holder==='QB'&&e.vx>.45&&sp<e.top*.80){action='backpedal';headingOverride=-90}
   if(cb){
    // Continue using the V26 coverage controller. Action overrides are shared with all 22.
    if(has&&!contact&&!over){
     // Coverage footwork is no longer appropriate after an interception.
     r.returnCtrl??=new FluidLocomotionController({role:'DB',id:i,heading:q.heading,build,worldToModel:.50});
     q=r.returnCtrl.step(dt,e.vx||0,e.vy||0,{hasBall:true,action:'live'});r.offset=[0,0];
    }
    if(actionPose)q={...q,pose:actionPose,state:special||'action'};
    if(headingOverride!=null&&actionPose)q={...q,heading:headingOverride};
   }else{
    // Action poses still pass through the skeletal mixer; facing is explicit
    // for pocket and pass-set animations, never reversed by retreating feet.
    q=r.ctrl.step(dt,e.vx||0,e.vy||0,{hasBall:has,action,actionPose,facing:headingOverride});
    if(headingOverride!=null){
     if(action==='block'||action==='ready'||action==='pocket'||actionPose){r.ctrl.heading=headingOverride;r.ctrl.base.heading=headingOverride;q.heading=headingOverride}
    }
    const active=q.plantSide&&q.cutStage>=2&&q.cutStage<=4;
    if(active){let p=rig(q.pose,build,{role}),foot=p.legs[q.plantSide==='right'?0:1],point=footContactPoint(foot),a=deg(q.heading);if(foot.contact){r.offset=r.lock.offset([e.x,e.y],[(Math.cos(a)*point[0]+Math.sin(a)*point[1])/.50,(-Math.sin(a)*point[0]+Math.cos(a)*point[1])/.50],q.plantSide,true);this.metrics.footLocks++}else{r.lock.reset();r.offset=r.offset.map(x=>x*.7)}}
    else{r.lock.reset();r.offset=r.offset.map(x=>x*.7)}
    this.metrics.states[q.state]=(this.metrics.states[q.state]||0)+1;
   }
   if(special.startsWith('directional')){q={...q,pose:actionPose,heading:headingOverride,state:special};r.offset=[0,0];if(e.key===contact.def&&carrier){
    const a=deg(contact.approach),gap=contact.finish==null?1.02:.95+Math.min(.28,(this.motionClock-contact.finish)*.35);
    const dx=carrier.x-Math.sin(a)*gap-e.x,dy=carrier.y-Math.cos(a)*gap-e.y,k=Math.max(1,Math.hypot(dx,dy)/1.2);r.offset=[dx/k,dy/k];
   }}
   let desired=0,leverage=0,press=0,read=0;
   const gaze=t=>clamp(-wrapAngle(headingOf(t.x-e.x,t.y-e.y)-q.heading),-105,105);
   if(!special&&S.phase==='live'&&e.side==='off'&&['WR','TE'].includes(role)&&!engaged&&sp>1.6&&S.call?.startsWith('pass')){
    const glance=(S.t+i*.147)%1.37;
    if(target){desired=gaze(S.ball);read=1}
    else if(!f&&S.ball.holder==='QB'&&S.t>.45&&glance>.32&&glance<.99){desired=gaze(S.ents.QB);read=1}
   }
   if(!special&&cb&&['live','carry'].includes(S.phase)&&e.mode==='cover'){
    const info=r.coverInfo,wr=S.ents[info?.receiver];
    if(wr){
     const relative=gaze(wr);leverage=relative>=0?1:-1;
     if(info.ballRead){desired=gaze(S.ball);read=1;press=info.gap<2.4?1:0}
     else {desired=clamp(relative,-85,85);press=info.gap<2.0?2:info.gap<3.5?1:0}
    }
   }
   if(special||S.phase==='presnap'||over){r.lookValue=0;r.look=0;r.leverage=0;r.press=0;r.read=0}
   else{
    const from=r.lookValue||0;if(Math.sign(desired)!==Math.sign(from)&&Math.abs(desired)>90&&Math.abs(from)>65)desired=Math.sign(from)*Math.abs(desired);
    r.lookValue=from+(desired-from)*Math.min(1,dt*9);
    r.look=Math.round(r.lookValue/20)*20;r.leverage=leverage;r.press=press;r.read=read;
    if(r.look&&e.side==='off'){this.metrics.routeLook=(this.metrics.routeLook||0)+1}
    if(cb&&press)this.metrics.cbLeverage=(this.metrics.cbLeverage||0)+1;
    if(cb&&read)this.metrics.cbBallRead=(this.metrics.cbBallRead||0)+1;
   }
   if(target&&special!=='reach')head=clamp(-wrapAngle(headingOf(S.ball.x-e.x,S.ball.y-e.y)-q.heading),-55,55);
   else if(cb)head=q.headTurn||0;
   if(special==='fall'||special==='tackle'||special==='down'||special==='wrap'){r.offset=[0,0]}
   const line=special.startsWith('directional')?null:lineStep(r,e,S,pairs.get(e.key),dt);
   if(line){
    r.line=line;r.offset=line.offset;q={...q,heading:line.heading,state:'line_'+line.mode};head=0;special='';pitch=0;roll=0;
    if(!cb){r.ctrl.heading=line.baseHeading;r.ctrl.base.heading=line.baseHeading}
    this.metrics.lineModes[line.mode]=(this.metrics.lineModes[line.mode]||0)+1;
   }else{r.line=null;if(r.lineRelease){r.lineRelease.time-=dt;r.lineRelease.offset=r.lineRelease.offset.map(v=>v*.65);if(r.lineRelease.time>0)r.offset=r.lineRelease.offset;else r.lineRelease=null}}
   this.metrics.liveActions??={};if(/^(qb_|wr_presnap|db_presnap|wr_watch|db_watch)/.test(q.targetPose||q.pose))this.metrics.liveActions[(q.targetPose||q.pose).replace(/_\d+$/,'')]=(this.metrics.liveActions[(q.targetPose||q.pose).replace(/_\d+$/,'')]||0)+1;
   if(line){r.look=0;r.press=0;r.read=0;r.leverage=0}
   if(special==='down'||special==='fall'||special==='tackle'){
    if(r.downAt==null)r.downAt=r.clock;r.ground=Math.min(16,1+Math.floor((r.clock-r.downAt)*24));
   }else{r.ground=0;r.downAt=null}
   r.receive=receiving?[receiveKind,Math.min(10,1+Math.floor(receiveAge/.42*10))]:null;
   if(r.receive){this.metrics.receiveStages??={};const k=role+' '+receiveKind;this.metrics.receiveStages[k]=(this.metrics.receiveStages[k]||0)+1}
   r.q=q;r.special=special;r.pitch=pitch;r.roll=roll;r.ball=poseBall;r.head=head;r.status=special||q.state;
  }
  this.prevSnapshot=Object.fromEntries(all.map(e=>[e.key,{x:e.x,y:e.y,vx:e.vx,vy:e.vy}]));
 }
 descriptor(e,away,fx=1){let r=this.states.get(e.key),q=r?.q;if(!q)return null;
  const ct=this.contact;
  if(ct&&(e.key===ct.car||e.key===ct.def)){
   const c=this.states.get(ct.car),d=this.states.get(ct.def),S=this.current;
   const kit=k=>S.ents[k].side==='off'?'home':'away';
   return {role:c.role,build:c.build,skin:c.skin,appearance:c.appearance,number:c.number,kit:kit(ct.car),pose:'contact_pair',yaw:Math.round(visualYaw(ct.heading*fx)/15)*15,head:0,ball:!!c.ball,special:'pair',pitch:0,roll:0,pair:{type:ct.type,angle:Math.round(wrapAngle(ct.approach-ct.heading)*fx/15)*15,stage:ct.stage,def:{role:d.role,build:d.build,skin:d.skin,appearance:d.appearance,number:d.number,kit:kit(ct.def)}}};
  }
  let pose=normalizePose(q.pose);if(!isPose(pose))pose='stance_'+r.role;
  const line=r.line?[r.line.mode,r.line.phase,r.line.amount,r.line.dir,r.line.lateral,r.line.stage,r.line.entry,r.line.reach,r.line.hand,r.line.load,r.line.combo,r.line.exit]:null;
  return {...(r.receive?{receive:r.receive}:{}),...(line?{line}:{}),...(r.look||r.press||r.read?{look:r.look*fx,leverage:r.leverage*fx,press:r.press,read:r.read}:{}),role:r.role,build:r.build,skin:r.skin,appearance:r.appearance,number:r.number,...(r.ground?{ground:r.ground}:{}),kit:away?'away':'home',pose:line?'block_engaged':pose,yaw:Math.round(visualYaw(q.heading*fx)/15)*15,head:Math.round(r.head*fx/15)*15,ball:!!r.ball,special:r.special==='swat'?'swat':'',pitch:r.pitch,roll:r.roll}
 }
 enableManual(v){this.manualAtlas=v?new ManualAtlas(this.cache):null;this.metrics.manualExact??=0;this.metrics.manualApprox??=0;this.metrics.manualRenderMs??=0;this.metrics.manualFallback??=0}
 beginDraw(){this.remaining=this.budget;this.metrics.frames++}
 manualFrame(key,d,S,e,r){
  const qa=this.manualAtlas;
  const target=S.ball.flight?.target===e.key;
  const important=!!d.pair||!!d.ball||!!d.receive||!!d.ground||e.key==='QB'&&(/^(qb_throw|passload)/.test(d.pose)||r.special==='throw_follow')||(target&&S.ball.flight?.t0+S.ball.flight?.T-S.t<.32)||d.special==='swat';
  if(!d.pair){const near=qa.nearest(key,d,important);if(near){this.metrics.manualApprox++;return near}}
  const t=performance.now();const c=toCanvas(renderDescriptor(d),this.factory);
  this.cache.set(key,c);qa.add(key,d,c);qa.created++;this.metrics.manualExact++;this.metrics.manualRenderMs+=performance.now()-t;return c;
 }
 draw(ctx,cam,S,e,team,away){
  const r=this.states.get(e.key),d=this.descriptor(e,away,cam.fx||1);if(!d||S.kind){this.metrics.fallback++;return false}
  if(d.pair&&e.key===this.contact.def){this.metrics.draws++;this.metrics.counts[e.key]=(this.metrics.counts[e.key]||0)+1;this.metrics.pairMembers=(this.metrics.pairMembers||0)+1;return true}
  const key=descriptorKey(d);let c=this.cache.get(key);
  if(!c&&this.manualAtlas){c=this.manualFrame(key,d,S,e,r)}
  else if(!c){this.metrics.skipped++;if(this.remaining>0){c=toCanvas(renderDescriptor(d),this.factory);this.cache.set(key,c);this.remaining--;this.metrics.newFrames++}else if(r.last)c=r.last;else{this.metrics.fallback++;return false}}else this.metrics.hits++;
  if(d.pair)this.metrics.pairFrames=(this.metrics.pairFrames||0)+1;
  r.last=c;if(r.line){this.metrics.lineFrames++;if(r.line.contact)this.metrics.lineContacts++;if(r.line.combo)this.metrics.comboFrames++;if(r.line.exit||r.line.mode==="recover"||r.line.mode==="shed")this.metrics.releaseFrames++;}this.metrics.draws++;this.metrics.counts[e.key]=(this.metrics.counts[e.key]||0)+1;if(r.special)this.metrics.contacts++;
  // All players use one world scale, with only body-type variation in the rig.
  const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale),[sx,sy]=cam.toScreen(e.x+r.offset[0],e.y+r.offset[1]);ctx.imageSmoothingEnabled=false;
  const dest=[Math.round(sx-native.anchorX*sc),Math.round(sy-native.anchorY*sc),Math.round(native.width*sc),Math.round(native.height*sc)];
  drawFrame(ctx,c,dest);return true
 }
 drawShadow(ctx,cam,S,e){
  const ct=this.contact;if(!ct||(e.key!==ct.car&&e.key!==ct.def))return false;
  if(e.key===ct.car)return true;
  const car=S.ents[ct.car],d=this.descriptor(car,car.side==='def',cam.fx||1),key=descriptorKey(d);
  let parts=this.shadowCache.get(key);
  if(!parts){const {car:a,def:b,fall}=solveContactPair(d);parts={fall,list:[a,b].map(p=>[p.hip,p.spineSection(.36).C,p.head,...p.legs.map(l=>l.knee)])};this.shadowCache.set(key,parts)}
  const [sx,sy]=cam.toScreen(car.x,car.y),k=3.3*(cam.man||1)*cam.s/1.76,aa=deg(d.yaw),bb=deg(native.elevation),screen=p=>[sx+(p[0]*1.14*Math.cos(aa)+p[1]*1.12*Math.sin(aa))*k,sy+(-p[0]*1.14*Math.sin(aa)+p[1]*1.12*Math.cos(aa))*Math.sin(bb)*k];
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();
  for(const list of parts.list){for(let i=0;i<list.length;i++){const p=list[i],q=screen(p),r=(i===0?.22:i===1?.22:i===2?.14:.13)*k; if(parts.fall<.25&&i>0)continue;ctx.moveTo(q[0]+r,q[1]);ctx.ellipse(q[0],q[1],r,Math.max(1,r*.38),0,0,Math.PI*2);}}
  ctx.fill();return true;
 }
 drawSideline(ctx,cam,team,away,it,near){
  const d=sidelineDescriptor(it,near,away,cam.fx||1);if(!d)return false;
  const key=descriptorKey(d);let c=this.cache.get(key);
  if(!c){this.metrics.sideMissing++;return false}
  this.metrics.sideDraws++;this.metrics.sideBuilds[d.build]=(this.metrics.sideBuilds[d.build]||0)+1;
  const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale)*it.scale*(d.pose==='seat'?1:d.build==='power'?1.055:d.build==='lean'?.985:1),[sx,sy]=cam.toScreen(it.x,it.y);
  const dest=[Math.round(sx-native.anchorX*sc),Math.round(sy-native.anchorY*sc),Math.round(native.width*sc),Math.round(native.height*sc)];ctx.imageSmoothingEnabled=false;
  drawFrame(ctx,c,dest);return true;
 }

}
