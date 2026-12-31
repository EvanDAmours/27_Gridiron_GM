// Baked once for roster players, or during custom player loading.
export function clips(p,team,kit,kicking=false,center=false){
 const list=[],add=(event,count,angles,ball=false)=>{
 for(const yaw of angles)for(let eventStage=0;eventStage<count;eventStage++)
 list.push({team,kit,role:p.role,number:p.number,skin:p.appearance.skinTone,appearance:p.appearance,build:p.build,ball,event,eventStage,yaw,head:0,pitch:0,roll:0});
 };
 if(kicking){
  const side=[75,-75];
  if(center)add('longsnap',6,side);
  if(p.role==='K')add('placekick',14,side);
  if(p.role==='P')add('placement',9,side);
 }else if(['DB','WR','TE','RB','QB'].includes(p.role)){
  if(p.role!=='QB'){
   if(p.role==='DB'){add('trailread',8,[75,-75]);add('trailpick',5,[75,-75],true)}
   add('present',2,[70,-70]);
   add('gather',5,[70,-70],true);
   add('highpoint',6,[70,-70],true);
   add('challenge',4,[70,-70]);
   add('pluck',6,[65,-65],true);
   add('layout',6,[80,-80],true);
  }
  add('bow',5,[0],true);add('flex',5,[0],true);
 }
 return list;
}
