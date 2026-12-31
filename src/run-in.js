// Full-resolution rear stride. Gameplay and the review use the same rig.
export function rearPose(p,team,kit,i){
 return {team,kit,role:p.role,build:p.build,number:p.number,skin:p.appearance.skinTone,appearance:p.appearance,pose:'runhuman_'+(i+1),yaw:180,head:0,pitch:0,roll:0,ball:false};
}
export function paintRear(ctx,sheet,actor){
 const i=Math.round(actor.phase*24)%24,s=actor.height/(1.76*44);
 ctx.drawImage(sheet,i%6*144,Math.floor(i/6)*136,144,136,actor.footX-72*s,actor.footY-108*s,144*s,136*s);
}
