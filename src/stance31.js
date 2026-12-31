import {rig,twoBone,add} from './v26/rig.js';
import {lookFor} from './v26/groundContact.js';
import {renderPlayer,toCanvas} from './v26/player.js';
import {native} from './v26/fullEngine.js';

// Keep the feet and pads on one rig through the wave, tracking and secure.
export function pose31(profile,team,kit,sign,index,factory){
 const qb=index===0,p=rig(qb?'stance_QB':'model_stand',profile.build,{role:profile.role});
 p.ball=null;
 p.arms=p.arms.map((a,i)=>{
  const side=i?1:-1;
  let target=p.loc(side*.115,.36,.255+i*.018),pole=[side*.12,-.45,-1];
  if(!qb){
   const wave=[0,.31,.15,-.03,-.20,-.03,.15][index];
   if(index<=6&&i===0){
    target=add(a.shoulder,[-wave,.09,.59-Math.abs(wave)*.21]);
    pole=[-.6,-.6,.12];
   }else if(index<=6) target=p.loc(.32,.17,.035);
   else target=p.loc(side*.13,index===7?.43:index===8?.38:.225,index===7?.55:index===8?.43:.30);
  }
  const [elbow,hand]=twoBone(a.shoulder,target,.315,.275,pole);
  return {...a,elbow,hand,open:true,relaxed:false,handIntent:'press'};
 });
 if(index>=8){p.ballGrip='both';p.ball={center:p.loc(0,index===8?.39:.235,index===8?.46:.315),axis:[.08,.6,.8]}}
 const opts={...native,team,kit,pose:p.name,yaw:sign*(qb?64:36),rigOverride:p};
 return toCanvas(renderPlayer(lookFor(profile),opts),factory);
}
