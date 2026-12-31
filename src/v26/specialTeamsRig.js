// Ground-supported kicking phases: plant, swing through, follow through,
// recovery. Native kick timing and ball flight remain in arcade/kick.js.
import {rig,blendRig,add,mul,twoBone,norm,lerp} from './rig.js';
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const aim=(p,i,goal,open=true)=>{let a=p.arms[i],s=i?1:-1,[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,add(mul(p.X,s*.7),mul(p.up,-.6)));return {...a,elbow,hand,open,relaxed:false,handIntent:open?'press':'ball'}};
const legs=(p,i,target,contact,tilt=0)=>{const a=p.legs[i],[knee,ankle]=twoBone(a.hip,target,.435,.420,add(mul(p.F,1),mul(p.X,i?.08:-.08)));return {...a,knee,ankle,footTilt:tilt,footYaw:8,footBank:0,footFlex:0,contact}};
export function specialTeamsRig(d){
 const i=d.eventStage||0,base=n=>rig(n,d.build,{role:d.role});let p;
 if(d.event==='longsnap'){
  p=base(i===5?'stance_DL':'stance_OL');
  const [y,z]=[[.52,.14],[.37,.17],[.02,.25],[-.26,.36],[.04,.48],[.61,.71]][i];
  p.arms=p.arms.map((a,j)=>aim(p,j,[(j?1:-1)*(i<5?.095:.21),y,z]));p.ball=null;
 }else if(d.event==='placekick'){
  p=base(['model_stand','runjog_1','runhuman_3','runhuman_6','runhuman_9','runhuman_12','runhuman_15','runhuman_1','runhuman_1','runhuman_1','model_stand','model_stand','runjog_3','model_stand'][i]);
  if(i>=6&&i<=11){
   // Set the support foot through contact and let the hips rise into the finish.
   p=blendRig(base('runhuman_1'),base('model_stand'),[.08,.28,.48,.62,.8,.95][i-6],'strike',{ball:'none'});
   const [y,z,tilt]=[[-.53,.64,-58],[-.48,.36,-47],[-.22,.18,-33],[.23,.145,-14],[.61,.37,-8],[.73,.71,4]][i-6];
   p.legs=[legs(p,0,[-.15,[.32,.19,.11,.09,.08,-.03][i-6],.10],true),legs(p,1,[.15,y,z],false,tilt)];
   p.arms=[aim(p,0,p.loc(-.65,.23-(i-6)*.08,.46)),aim(p,1,p.loc(.41,-.32+(i-6)*.1,.21))];
  }
  p.ball=null;
 }else if(d.event==='holder'||d.event==='placement'){
  p=base('stance_RB');
  if(d.event==='placement')p=blendRig(p,base('stance_OL'),[.18,.12,.09,.2,.42,.65,.71,.46,.19][i],'kneel',{ball:'none'});
  const hip=p.hip;
  // Lower the entire pelvis and trunk, then articulate one planted leg
  // and one kneeling leg. Model is grounded by fullEngine's mesh pass.
  const shift=d.event==='placement'?[0,-hip[1],.51-hip[2]]:[0,0,-.31],move=v=>add(v,shift),loc=p.loc,spine=p.spineSection;
  p={...p,hip:move(hip),head:move(p.head),neck:move(p.neck),neckPath:p.neckPath?.map(move),loc:(...v)=>move(loc(...v)),spineSection:z=>{const s=spine(z);return {...s,C:move(s.C)}},arms:p.arms.map(a=>({...a,shoulder:move(a.shoulder),elbow:move(a.elbow),hand:move(a.hand)})),legs:p.legs.map(l=>({...l,hip:move(l.hip)}) )};
  p.legs[0]=legs(p,0,[-.16,.29,.105],true);p.legs[1]=legs(p,1,[.16,-.42,.12],true,-48);
  p.arms=p.arms.map((a,j)=>aim(p,j,p.loc((j?1:-1)*.10,.31,.04),true));p.ball=d.ball?{center:[0,.34,.16],axis:[0,0,1]}:null;p.ballGrip='both';p.eventGrip=true; // one ball, rendered by the holder until native flight
  if(d.event==='placement'){
   // Fixed front sole and back knee, independent of spine flexion.
   const fixed=base('stance_RB');
   p.legs=fixed.legs.map((l,j)=>{
    const hip=[l.hip[0],0,.51];
    const ankle=j?[.16,-.39,.215]:[-.16,.34,.096];
    const [knee]=twoBone(hip,ankle,.435,.420,[j?.075:-.075,1,0]);
    return {...l,hip,knee,ankle,footTilt:j?-69:0,footYaw:j?6:-5,footBank:0,footFlex:0,contact:true};
   });
   const [y,z]=[[.48,.52],[.65,.69],[.78,.78],[.61,.68],[.59,.48],[.62,.31],[.64,.27],[.54,.42],[.37,.66]][i];
   p.arms=p.arms.map((a,j)=>aim(p,j,[j?.15:-.055,i>=6&&!j?.27:y,i>=6&&!j?.64:z-(i===5&&!j?.15:0)]));
   p.ball=null;
  }
 }else if(d.event==='snapper'){
  p=base('stance_OL');p.arms=p.arms.map((a,j)=>aim(p,j,[p.legs[j].ankle[0]*.5,.29,.16],true));p.ball=null;
 }else{
  const punt=d.event==='puntkick';
  if(i===0){p=punt?base('catch_chest'):base('model_stand');if(punt){p.ball={center:p.loc(0,.39,.37),axis:p.F};p.arms=p.arms.map((a,j)=>aim(p,j,p.loc((j?1:-1)*.11,.38,.37),true));p.ballGrip='both';p.eventGrip=true}else p.ball=null}
  else if(i===1){p=base('runhuman_7');p.ball=null;if(punt&&d.ball){p.arms=p.arms.map((a,j)=>aim(p,j,p.loc((j?1:-1)*.095,.38,.25),true));p.ball={center:p.loc(0,.42,.25),axis:p.F};p.ballGrip='both';p.eventGrip=true}}
  else if(i===2){p=base('runhuman_13');p.ball=null;p.legs[0]=legs(p,0,[-.15,.16,.10],true);p.legs[1]=legs(p,1,[.17,-.43,.48],false,-32)}
  else if(i===3){p=base('model_stand');p.legs[0]=legs(p,0,[-.15,.12,.105],true);p.legs[1]=legs(p,1,[.17,.64,.52],false,8);p.ball=null}
  else if(i===4){p=base('model_stand');p.legs[0]=legs(p,0,[-.17,.09,.105],true);p.legs[1]=legs(p,1,[.12,.67,.79],false,12);p.ball=null}
  else{p=base('runjog_3');p.ball=null}
  if(i>=2&&i<=4){p.arms=[aim(p,0,p.loc(-.39,.08,.51)),aim(p,1,p.loc(.30,-.06,.27))]}
 }
 return {p,lift:0,pitch:0,roll:0,grounded:true};
}
