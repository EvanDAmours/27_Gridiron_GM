import {headingOf,wrapAngle} from './locomotion.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x);return x*x*(3-2*x)};
export const TACKLE_POSES=['front','rear','sideleft','sideright'].flatMap(type=>['def','car'].flatMap(actor=>Array.from({length:12},(_,i)=>'contact_'+type+'_'+actor+'_'+(i+1))));
export function contactDirection(car,def,heading){
 const angle=wrapAngle(headingOf(def.x-car.x,def.y-car.y)-heading),a=Math.abs(angle);
 return a<60?'front':a>120?'rear':angle<0?'sideleft':'sideright';
}
// Separate loading, impact, drive, loss of base, and a later defender follow.
// The tackler retains a planted base until the carrier is already falling.
export function tacklePhases(u){
 u=clamp(u);
 return {u,load:sm(u/.12),impact:sm((u-.035)/.13),drive:sm((u-.14)/.30),
  carFall:sm((u-.36)/.48),defFall:sm((u-.52)/.42),settle:sm((u-.86)/.14)};
}
export function contactFrame(c,actor,age,wrapped=false){
 const u=wrapped?Math.min(.32,age/.45*.32):clamp(age/.88),stage=1+Math.min(11,Math.floor(u*12));
 return {pose:'contact_'+c.type+'_'+actor+'_'+stage,pitch:0,roll:0};
}
export function contactAction(name,role){
 const m=/^contact_(front|rear|sideleft|sideright)_(def|car)_(\d+)$/.exec(name);if(!m)return null;
 const [,kind,actor,k]=m,u=(+k-1)/11,p=tacklePhases(u),side=kind==='sideleft'?-1:1,isSide=kind.startsWith('side'),def=actor==='def',lb=role==='LB'||role==='DL';
 let h,tilt,twist,head,hands,feet,heel,lift;
 if(def){
  // Lower shoulder target and long rear drive leg, front knee loaded; the
  // defender does not kneel at first contact.
  h=.865-.075*p.load+.018*p.drive-.035*p.defFall;
  tilt=20+20*p.impact+6*p.drive-8*p.defFall;
  twist=(isSide?side:1)*(5+12*p.drive);head=-twist*.45;
  const z=kind==='rear'?(lb?.22:.16):(lb?.32:.24);
  hands=[[-mix(.28,.15,p.impact),.35+.15*p.impact,z],[mix(.28,.15,p.impact),.35+.15*p.impact,z+.045]];
  if(isSide){hands[side<0?0:1][1]+=.07;hands[side<0?1:0][2]-=.06}
  // A genuine staggered drive step. Inside foot stays forward while the
  // trailing leg extends through hip, knee and toe before recovering.
  const step=sm((u-.19)/.21),recover=sm((u-.43)/.20);
  feet=[[-.20,-.29-.20*p.impact+.50*step-.09*recover,.105],[.20,.28+.13*p.impact-.15*step,.105]];
  heel=18+15*p.impact-14*step;lift=.065*Math.sin(Math.PI*step)+.035*p.defFall;
 }else{
  const recoil=p.impact*(1-p.drive);
  h=.92-.035*recoil-.075*p.drive-.045*p.carFall;
  tilt=kind==='front'?16-22*recoil-9*p.drive:kind==='rear'?14+26*recoil+14*p.drive:14+9*p.drive;
  twist=isSide?-side*(9+22*p.drive):kind==='front'?-12*p.impact:12*p.impact;head=-twist*.52;
  hands=[[-.20,.26,.23],[.10,.30,.23]];
  feet=[[-.18,-.20-.14*p.impact,.105],[.19,.29+.12*p.impact,.105]];
  if(kind==='front'){feet[0][1]-=.18*p.drive;feet[1][1]-=.26*p.carFall;}
  if(kind==='rear'){feet[0][1]+=.30*p.drive;feet[1][1]+=.15*p.drive;}
  if(isSide){feet[0][0]-=.11*p.impact;feet[1][0]+=.16*p.impact;feet[side<0?1:0][1]+=.14*p.drive;}
  heel=9+20*p.impact;lift=.075*p.carFall+.035*recoil;
 }
 return {kind:'contact_'+kind,u,hip:[0,0,h],tilt,twist,head,hands,feet,heel,lift,ball:!def,palm:def?(p.impact<.5?'press':'wrap'):'relax'};
}
