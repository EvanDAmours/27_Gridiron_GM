// V26 CB state machine; movement input remains authoritative, no changes to gameplay.
import {wrapAngle,headingOf,visualYaw,gaitProfile,cadenceForSpeed} from './locomotion.js';
import {MotionChain} from './motionChain.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},blend=(a,b,t)=>a+wrapAngle(b-a)*t,mod=x=>((x%1)+1)%1;
export class CoverageController{
 constructor({heading=-90,build='lean',worldToModel=.50}={}){this.heading=heading;this.build=build;this.worldToModel=worldToModel;this.phase=0;this.clock=0;this.speed=0;this.profile='runjog';this.chain=new MotionChain({build});this.kind='ready';this.turn=null;this.look=0;}
 step(dt,vx,vy,{mode='pedal',face=-90,track=face,ballTrack=0,preferredTurn=1,readyVariant='ready'}={}){
  dt=clamp(dt,0,.06);this.clock+=dt;const speed=Math.hypot(vx,vy),raw=(speed-this.speed)/Math.max(.001,dt),old=this.speed;this.speed=speed;
  const moving=speed>.25,desired=moving?headingOf(vx,vy):this.heading,coverage=['ready','pedal','shuffle'].includes(mode),target=coverage?face:desired;
  let diff=wrapAngle(target-this.heading);if(Math.abs(diff)>170)diff=Math.abs(diff)*preferredTurn;
  const last=this.kind;
  if(!this.turn&&!coverage&&moving&&(last==='pedal'||last==='shuffle'||last==='ready'&&Math.abs(diff)>20||last==='carry'&&Math.abs(diff)>48&&speed>2)){
   let open=(last==='pedal'||last==='shuffle')&&Math.abs(diff)>78;let kind=open?'open':'drive';
   this.turn={kind,dir:diff>=0?'left':'right',from:this.heading,delta:diff,t:0,d:open?.40:.30};
  }
  let pose,state,plantSide=null,stage=null;
  if(this.turn){
   const tr=this.turn;tr.t+=dt;let u=clamp(tr.t/tr.d);stage=Math.min(9,Math.floor(u*10));this.heading=tr.from+tr.delta*smooth((u-.08)/.87);
   state=tr.kind;pose='cb_'+tr.kind+'_'+tr.dir+'_'+(stage+1);plantSide=tr.dir==='left'?'right':'left';
   if(u>=1){this.turn=null;this.phase=plantSide==='right'?.42:.92}
  }else if(mode==='ready'||!moving){
   state='ready';this.heading=blend(this.heading,face,Math.min(1,dt*5));pose=readyVariant==='presnap'?'db_presnap_'+(1+Math.floor(mod(this.clock*.40)*12)):readyVariant==='postplay'?'db_watch_'+(1+Math.floor(mod(this.clock*.34)*12)):'cb_ready_'+(1+Math.floor(mod(this.clock*.32)*8));
  }else if(mode==='pedal'){
   state='pedal';this.heading=blend(this.heading,face,Math.min(1,dt*8));
   this.phase=mod(this.phase+dt*clamp(speed*this.worldToModel*.62/.60,.28,2.30));pose='cb_pedal_'+(1+Math.floor(this.phase*20));
  }else if(mode==='shuffle'){
   state='shuffle';this.heading=blend(this.heading,face,Math.min(1,dt*7));let h=this.heading*Math.PI/180,side=vx*Math.cos(h)-vy*Math.sin(h)>=0?'left':'right';
   this.phase=mod(this.phase+dt*clamp(speed*this.worldToModel*.61/.30,.36,2.15));pose='cb_shuffle_'+side+'_'+(1+Math.floor(this.phase*20));
  }else{
   state='carry';this.heading=blend(this.heading,desired,Math.min(1,dt*10));this.profile=gaitProfile(speed,this.profile,raw);
   this.phase=mod(this.phase+dt*cadenceForSpeed(speed,this.profile,this.worldToModel,this.build));pose=this.profile+'_'+(1+Math.floor(this.phase*24));
  }
  this.kind=state;let look=clamp(-wrapAngle(track-this.heading),-60,60);this.look+=(look-this.look)*Math.min(1,dt*(ballTrack?13:8));
  return {pose:this.chain.step(dt,pose),targetPose:pose,heading:this.heading,yaw:visualYaw(this.heading),state,plantSide,cutStage:stage,headTurn:this.look,speed,phase:this.phase};
 }
}
