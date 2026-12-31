// World velocity is measured in field yards per second, not screen pixels.
// Heading: 0 = toward the viewer (+world Y), +90 = screen-right (+world X),
// +180 = away. The player's left turn increases this heading.
const rad=Math.PI/180;
export const wrapAngle=a=>((a+180)%360+360)%360-180;
export const headingOf=(vx,vy)=>Math.atan2(vx,vy)/rad;
export const HEADINGS=[0,45,90,135,180,-135,-90,-45];
// The camera is a slightly illustrative 3/4 view of lateral movement.
// For diagonal/rear movement, use the physically different front/back poses
// rather than flipping one side-facing bitmap.
const yawTable=[0,45,72,135,180,-135,-72,-45];
export function quantizeHeading(heading){const i=((Math.round(heading/45)%8)+8)%8;return {heading:HEADINGS[i],yaw:yawTable[i],index:i}}
const blend=(a,b,t)=>a+wrapAngle(b-a)*t;
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const smooth=t=>t*t*(3-2*t);
const cutDuration=.36;
// Continuously project body yaw between existing eight game camera headings.
export function visualYaw(heading){const u=((heading%360)+360)%360/45,i=Math.floor(u),a=yawTable[i],b=yawTable[(i+1)%8];return wrapAngle(a+wrapAngle(b-a)*(u-i));}
// Animation-effective distance is sprite scale vs field scale, not an
// assertion that game yards equal body metres at this camera. Calibrate in the
// host game. Three stride-length bands avoid slow motion or frantic shuffling.
export const GAIT_PROFILES={runjog:.72,runaccel:.88,runhuman:1,runsprint:1.10};
export function gaitProfile(speed,prior='runhuman',acceleration=0){
 // A forward drive phase is selected by measured velocity change, not by
 // a timer unrelated to the player. Hysteresis prevents flickering gaits.
 if(speed>=2.5&&speed<7.85&&acceleration>(prior==='runaccel'?.65:1.8))return 'runaccel';
 if(prior==='runjog'&&speed<5.7||speed<5.1)return 'runjog';
 if(prior==='runsprint'&&speed>8.0||speed>8.6)return 'runsprint';
 return 'runhuman';
}
export function cadenceForSpeed(speed,profile='runhuman',worldToModel=.50,build='balanced'){
 return clamp(speed*worldToModel/(supportDistance(GAIT_PROFILES[profile]||1,profile==='runaccel'?1:0,build)/DUTY),0,2.65);
}
const runPose=(profile,phase,ball)=>profile+(ball?'_ball_':'_')+(1+Math.floor(((phase%1)+1)%1*24));

// Finite state API for the live game. Trigger once on meaningful directional
// change; retain the planted-side decision through the whole cut. It uses
// speed and world velocity, not the player's previous left/right bitmap.
export class LocomotionController{
 constructor({heading=90,phase=0,worldToModel=.50,build='balanced'}={}){this.heading=heading;this.phase=phase;this.cut=null;this.speed=0;this.acceleration=0;this.profile='runjog';this.worldToModel=worldToModel;this.build=build;this.coverage=false}
 reset(heading=this.heading){this.heading=heading;this.phase=0;this.cut=null;this.speed=0;this.acceleration=0;this.profile='runjog';this.coverage=false}
 step(dt,vx,vy,{hasBall=false,coverage=false,facing=null}={}){
  dt=clamp(dt,0,.06);const speed=Math.hypot(vx,vy),priorSpeed=this.speed;this.speed=speed;
  const raw=dt>0?clamp((speed-priorSpeed)/dt,-18,18):0;this.acceleration+=(raw-this.acceleration)*(1-Math.exp(-dt*9));
  const desired=coverage?(Number.isFinite(facing)?facing:this.heading):(speed>.2?headingOf(vx,vy):this.heading),diff=wrapAngle(desired-this.heading),wasCoverage=this.coverage;this.coverage=coverage;
  if(coverage){this.cut=null;this.heading=blend(this.heading,desired,Math.min(1,dt*11));}
  else if(!this.cut&&priorSpeed>1.6&&speed>1.6&&Math.abs(diff)>(wasCoverage?20:28)){
   this.cut={direction:diff>0?'left':'right',elapsed:0,from:this.heading,to:desired,hipOpen:wasCoverage,duration:clamp(cutDuration+Math.abs(diff)*.0005,.36,.46)};
  }
  let pose='model_stand',plantSide=null,stage=null,cutProgress=null;
  if(this.cut){
   const c=this.cut;c.elapsed+=dt;const u=clamp(c.elapsed/c.duration,0,1);cutProgress=u;stage=Math.min(7,Math.floor(u*8));
   // Hold incoming heading during gather; rotate rapidly through loaded
   // outside leg then finish opening the hips as the new stride begins.
   this.heading=blend(c.from,c.to,smooth(clamp((u-.13)/.78,0,1)));
   pose=(c.hipOpen&&!hasBall?'hipturn_':hasBall?'routecut_ball_':'routecut_')+c.direction+'_'+(stage+1);
   plantSide=c.direction==='left'?'right':'left';
   if(u>=1){this.cut=null;this.phase=plantSide==='right'?.42:.92;}
  }else if(speed>.2&&!coverage){
   this.heading=blend(this.heading,desired,Math.min(1,dt*14));this.profile=gaitProfile(speed,this.profile,this.acceleration);this.phase=(this.phase+dt*cadenceForSpeed(speed,this.profile,this.worldToModel,this.build))%1;pose=runPose(this.profile,this.phase,hasBall);
  }
  const q=quantizeHeading(this.heading);return {pose,heading:this.heading,yaw:visualYaw(this.heading),index:q.index,cutStage:stage,cutProgress,plantSide,speed,phase:this.phase,profile:this.profile,acceleration:this.acceleration,cadence:cadenceForSpeed(speed,this.profile,this.worldToModel,this.build)};
 }
}
// Random-access evaluation for replay, deterministic from a sampled path.
// Look ahead/behind to identify a route break and transition body orientation
// over that interval, rather than snapping from one side image to another.
function velocity(sample,t){const a=sample(Math.max(0,t-.025)),b=sample(t+.025);return [(b[0]-a[0])/.05,(b[1]-a[1])/.05]}
export function routeMotion(sample,t,{hasBall=false,phase=0,defaultHeading=90,build='balanced'}={}){
 const v=velocity(sample,t),speed=Math.hypot(...v);let heading=speed>.2?headingOf(...v):defaultHeading,cut=null,best=0;
 // Find actual corner in the neighborhood. For a piecewise path this locates
 // the turn's center even when the active frame is still on its approach.
 for(let j=Math.floor((t-.18)*60);j<=Math.ceil((t+.18)*60);j++){
  let k=j/60;if(k<.10)continue;
  const pre=sample(Math.max(0,k-.07)),mid=sample(k),post=sample(k+.07),a=[(mid[0]-pre[0])/.07,(mid[1]-pre[1])/.07],b=[(post[0]-mid[0])/.07,(post[1]-mid[1])/.07];
  if(Math.hypot(...a)<1.6||Math.hypot(...b)<1.6)continue;
  const from=headingOf(...a),to=headingOf(...b),d=wrapAngle(to-from),score=Math.abs(d)-Math.abs(t-k)*.8;
  if(Math.abs(d)>=22&&score>best){best=score;cut={from,to,d,k}}
 }
 if(cut){const u=clamp((t-cut.k+.18)/.36,0,.999),stage=Math.floor(u*8),dir=cut.d>0?'left':'right';heading=blend(cut.from,cut.to,smooth(u));let quant=quantizeHeading(heading);return {pose:(hasBall?'routecut_ball_':'routecut_')+dir+'_'+(stage+1),heading,yaw:visualYaw(heading),index:quant.index,cutStage:stage,plantSide:dir==='left'?'right':'left',cutTime:cut.k,cutProgress:u,speed}}
 let q=quantizeHeading(heading),pre=velocity(sample,Math.max(0,t-.10)),post=velocity(sample,t+.10),accel=(Math.hypot(...post)-Math.hypot(...pre))/.20,profile=gaitProfile(speed,'runhuman',accel),cycle=phase;
 // Deterministic replay from the path. Midpoint integration avoids jumping
 // phase when velocity changes; live code uses the actual accumulated phase.
 const n=Math.max(1,Math.ceil(t*20)),dt=Math.max(0,t)/n;
 for(let i=0;i<n;i++){let v=velocity(sample,(i+.5)*dt),sp=Math.hypot(...v);if(sp>.35){const a=velocity(sample,Math.max(0,(i+.5)*dt-.08)),b=velocity(sample,(i+.5)*dt+.08);cycle+=dt*cadenceForSpeed(sp,gaitProfile(sp,'runhuman',(Math.hypot(...b)-Math.hypot(...a))/.16))}}
 return {pose:runPose(profile,cycle,hasBall),heading,yaw:visualYaw(heading),index:q.index,cutStage:null,plantSide:null,speed,profile,cadence:cadenceForSpeed(speed,profile)};
}
// Optional visual foot locking for an integration using exact continuous rig.
// Track an outside foot in world coordinates while stage 1/2 is planted;
// return a bounded visual offset, separate from authoritative collision coords.
export class PlantLock {
 constructor(){this.anchor=null;this.side=null}
 reset(){this.anchor=null;this.side=null}
 offset(world,footWorld,side,active){
  if(!active||!side){this.reset();return [0,0]}
  if(this.side!==side||!this.anchor){this.anchor=[world[0]+footWorld[0],world[1]+footWorld[1]];this.side=side;return [0,0]}
  let dx=this.anchor[0]-world[0]-footWorld[0],dy=this.anchor[1]-world[1]-footWorld[1];
  return [clamp(dx,-.55,.55),clamp(dy,-.55,.55)]
 }
}

// Stateful live-play selector added in V11. Retains the V10 turn controller
// while providing non-running states. The renderer's output stays an atlas key.
import {DUTY,supportDistance} from './footRig.js';
import {MotionChain} from './motionChain.js';
import {readyPose,idlePose,engagePose,launchPose,brakePose,walkingPose,unblockPose,pocketPose,phaseIndex} from './fluidMotion.js';
const fluidRole=role=>{role=String(role).toUpperCase();if(['QB','RB','WR','OL','DL','LB','TE','DB'].includes(role))return role;if(['FB'].includes(role))return 'RB';if(['LT','LG','C','RG','RT'].includes(role))return 'OL';if(['DE','DT','NT','EDGE'].includes(role))return 'DL';if(['MLB','OLB'].includes(role))return 'LB';if(['CB','S','FS','SS'].includes(role))return 'DB';return 'WR'};
export class FluidLocomotionController{
 constructor({role='WR',id=0,heading=90,build='balanced',worldToModel=.50}={}){
  this.chain=new MotionChain({build});this.role=fluidRole(role);this.id=id;this.build=build;this.base=new LocomotionController({heading,phase:(id*.131)%1,worldToModel,build});this.clock=0;this.elapsed=0;this.kind='ready';this.heading=heading;this.walkPhase=0;this.coveragePhase=0;this.previousAction='ready';
 }
 reset(heading=this.heading){this.chain.reset();this.base.reset(heading);this.elapsed=0;this.kind='ready';this.heading=heading;this.previousAction='ready';this.coveragePhase=0}
 step(dt,vx,vy,{hasBall=false,action='live',actionPose=null,facing=null}={}){
  dt=clamp(dt,0,.06);this.clock+=dt;this.elapsed+=dt;
  const coverage=action==='backpedal'||action==='shuffleLeft'||action==='shuffleRight'||action==='dropback';
  const m=this.base.step(dt,vx,vy,{hasBall,coverage,facing}),speed=m.speed;
  if(speed>.25||coverage)this.heading=m.heading;
  let kind=this.kind,pose=m.pose;
  const change=k=>{if(this.kind!==k){this.kind=k;this.elapsed=0}kind=this.kind};
  if(actionPose){change('action');pose=actionPose}
  else if(action==='ready'){change('ready');pose=readyPose(this.role,this.clock,this.id)}
  else if(action==='block'){change('block');pose=engagePose(this.clock,this.id)}
  else if(action==='pocket'){change('pocket');pose=pocketPose(this.clock,this.id)}
  else if(coverage){
   change(action);this.coveragePhase=(this.coveragePhase+dt*clamp(speed*.44,.8,2.1))%1;
   pose=action==='backpedal'?'backfluid_'+(1+Math.floor(this.coveragePhase*8)):action==='dropback'?'dropfluid_'+(1+Math.floor(this.coveragePhase*8)):'shuffle_'+(action==='shuffleLeft'?'left':'right')+'_'+(1+Math.floor(this.coveragePhase*12));
  }
  else if(this.kind==='block'&&action!=='block'){change('unblock');pose=unblockPose(0)}
  else if(this.kind==='unblock'&&this.elapsed<.28){pose=unblockPose(this.elapsed/.28)}
  else if(m.cutStage!=null){change('cut');pose=m.pose}
  else if(this.kind==='brake'&&this.elapsed<.43&&m.acceleration<1.5){
   pose=(hasBall?'brakestep_ball_':'brakestep_')+(1+Math.min(7,Math.floor(this.elapsed/.43*8)));
  }
  else if(['run','cut','launch'].includes(this.kind)&&speed<5.6&&m.acceleration<-3.2){
   change('brake');pose=hasBall?'brakestep_ball_1':'brakestep_1';
  }
  else if(speed>1.3&&m.acceleration>1.8&&['ready','idle','walk','brake','unblock'].includes(this.kind)){change('launch');pose=hasBall?'runaccel_ball_1':launchPose(this.role,0)}
  else if(this.kind==='launch'&&this.elapsed<.17){pose=hasBall?'runaccel_ball_'+(1+Math.floor(this.elapsed/.17*8)):launchPose(this.role,this.elapsed/.17)}
  else if(speed>=3||speed>1.3&&this.kind==='launch'){change('run');pose=m.pose}
  else if(speed>.35){
   if(['run','cut','launch'].includes(this.kind)){change('brake');pose=hasBall?'brakestep_ball_1':'brakestep_1'}
   else{change('walk');this.walkPhase=(this.walkPhase+dt*clamp(speed*.45,.65,1.2))%1;pose=(hasBall?'walk_ball_':'walk_')+(1+Math.floor(this.walkPhase*12))}
  }else{
   if(['run','cut','launch','walk'].includes(this.kind)){change('brake');pose=hasBall?'brakestep_ball_1':'brakestep_1'}
   else {change('idle');pose=idlePose(this.clock,this.id,hasBall)}
  }
  this.previousAction=action;const q=quantizeHeading(this.heading);
  return {...m,targetPose:pose,pose:this.chain.step(dt,pose),heading:this.heading,yaw:visualYaw(this.heading),index:q.index,state:kind};
 }
}
