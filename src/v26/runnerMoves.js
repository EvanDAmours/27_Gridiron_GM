import {rig,blendRig} from './rig.js';
export const runnerMoveCounts={spin:10,juke_left:6,juke_right:6};
export function runnerMoveRig(d){
 const i=d.eventStage||0,make=n=>rig(n,d.build,{role:d.role}),hold=make('hold_1'),plant=make('stance_RB');
 let p,roll=0,yaw=d.yaw;
 if(d.event==='spin'){
  const q=[.18,.55,.70,.58,.48,.48,.60,.48,.24,0][i];
  const stride=make('runhuman_ball_'+[5,5,5,5,9,13,17,17,21,1][i]);
  p=blendRig(stride,plant,q,'runner_spin',{ball:'grip'});
  yaw+=[0,14,48,100,160,223,282,329,353,360][i];
  p.headTurn=-[0,9,18,24,21,18,15,8,2,0][i];
 }else{
  const dir=d.event==='juke_left'?-1:1,lead=dir<0?1:13;
  const stride=make('runhuman_ball_'+[lead,lead,lead,lead+2,lead+4,lead+8][i]);
  p=blendRig(stride,plant,[0,.55,.86,.55,.15,0][i],'runner_juke',{ball:'grip'});
  roll=dir*[0,-5,-10,7,9,2][i];p.headTurn=dir*[0,-4,-9,12,9,0][i];
 }
 p.name='hold_1';p.ballGrip='right';
 // The existing five-point grip solver keeps the football against the forearm.
 return {p,lift:0,pitch:0,roll,grounded:true,viewYaw:yaw};
}
export function runnerMoveClips(p,team,kit){
 const out=[];for(const [event,count]of Object.entries(runnerMoveCounts))for(const yaw of [75,-75])for(let eventStage=0;eventStage<count;eventStage++)out.push({team,kit,role:p.role,build:p.build,number:p.number,appearance:p.appearance,skin:p.appearance.skinTone,event,eventStage,yaw,ball:true,head:0,pitch:0,roll:0});return out;
}
export function carrierMove(S,e){
 if(S.ball?.holder!==e.key||S.phase!=='carry'||e.down>0||S.wrap)return null;
 const skill=S.skillMove,broken=S.move?.kind==='spin'?S.move:null,m=broken&&(!skill||broken.at>=skill.at)?broken:skill;
 if(!m||m.key&&m.key!==e.key)return null;
 const age=S.t-m.at,duration=m.kind==='spin'?.56:.36;if(age<0||age>=duration)return null;
 const cat=m.kind==='spin'?'spin':m.side<0?'juke_left':'juke_right',count=runnerMoveCounts[cat],u=age/duration;
 let stage=Math.min(count-1,Math.floor(u*count));if(cat==='spin'&&m.side<0)stage=count-1-stage;
 return {cat,stage,event:true,runnerMove:true};
}
