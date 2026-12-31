// Supplementary frames are generated before kickoff, never during a live play.
import {rig,twoBone,blendRig,add} from './v26/rig.js';
import {lookFor} from './v26/groundContact.js';
import {buildPlayer,toCanvas} from './v26/player.js';
import {renderMesh} from './v26/raster.js';
import {native} from './v26/fullEngine.js';

export const qbClips=['open','clap','point','readLeft','readRight','brace','drift','cross'];
export const skillClips=['extend','balance','toe'];
export function motionSheet(profile,team,kit,factory){
 const s=motionSteps(profile,team,kit,factory);
 for(let i=0;i<s.names.length;i++){const side=s.step(i);side(0);side(1)}
 return {c:s.c,names:s.names};
}
// The same sheet one clip at a time, giving the page a frame between clips (no long freeze while loading).
export async function motionSheetAsync(profile,team,kit,factory,tick){
 const s=motionSteps(profile,team,kit,factory);
 for(let i=0;i<s.names.length;i++){const side=s.step(i);await tick();side();await tick();side(0);await tick();side(1);await tick()}
 return {c:s.c,names:s.names};
}
function motionSteps(profile,team,kit,factory){
 const names=profile.role==='QB'?qbClips.concat(skillClips):skillClips;
 const c=factory(96*names.length,208),ctx=c.getContext('2d');
 const step=i=>{
  const name=names[i],make=n=>rig(n,profile.build,{role:profile.role});
  let p=make('stance_QB'),yaw=64;
  const reach=(j,target,pole)=>{
   const a=p.arms[j],[elbow,hand]=twoBone(a.shoulder,target,.315,.275,pole);
   Object.assign(a,{elbow,hand,open:true,relaxed:false,handIntent:'press'});
  };
  if(i<3&&profile.role==='QB'){
   p.ball=null;
   for(let j=0;j<2;j++)reach(j,p.loc((j?1:-1)*(name==='open'?.195:.046),.38,.32),[j?.18:-.18,-.4,-1]);
   if(name==='point'){reach(1,add(p.arms[1].shoulder,[.11,.57,.055]),[.22,0,-1]);p.headTurn=6}
  }else if(name.startsWith('read')||name==='brace'){
   p=make('throw_set');p.headTurn=name==='readLeft'?-39:name==='readRight'?31:9;
   yaw=name==='readLeft'?49:name==='readRight'?83:68;
   if(name==='brace')p=blendRig(p,make('stance_RB'),.57,'brace',{ball:'grip'});
  }else if(name==='cross'||name==='drift'){
   p=blendRig(make('throw_release'),make('runhuman_5'),.23,'release',{ball:'none'});
   const arm=p.arms[0],cross=name==='cross';
   reach(0,add(arm.shoulder,[cross?.38:-.29,.44,cross?.02:.22]),[-1,-.1,.5]);
   p.headTurn=cross?26:-22;yaw=cross?44:83;
  }else{
   const toe=name==='toe',push=name==='extend';
   p=blendRig(make('runhuman_ball_'+(toe?6:push?2:9)),make('stance_RB'),toe?.29:push?.14:.51,'hold_1',{ball:'grip'});
   p.name='hold_1';p.ballGrip='right';
   reach(1,add(p.arms[1].shoulder,push?[.12,.56,.04]:toe?[.48,-.12,.04]:[.44,.26,-.21]),[.7,-.23,-1]);
   p.headTurn=toe?-46:push?12:-8;yaw=toe?43:push?74:55;
  }
  const opts={...native,team,kit,pose:p.name,rigOverride:p};
  let mesh=null;
  /* (the build and each facing are separate steps, so the async sheet can give the page a frame between them) */
  return side=>{
   mesh??=buildPlayer(lookFor(profile),opts).mesh;if(side==null)return;
   const im=toCanvas(renderMesh(mesh,{...opts,yaw:side?yaw:-yaw}),factory);
   ctx.drawImage(im,24,12,96,104,96*i,104*side,96,104);
  };
 };
 return {c,names,step};
}
