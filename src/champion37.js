import {rig,twoBone,add} from './v26/rig.js';
import {lookFor} from './v26/groundContact.js';
import {renderPlayer,toCanvas} from './v26/player.js';
import {native} from './v26/fullEngine.js';
export function championSheet(profile,team,kit,factory){
 const sheet=factory(7*88,116+2*96),ctx=sheet.getContext('2d'),hands=[];
 for(let j=0;j<=6;j++){
  const p=rig('model_stand',profile.build,{role:'QB'}),u=j/6;
  p.headTurn=-20*(1-u);p.ball=null;
  const a=(u-.18)*1.85;
  p.arms.forEach((arm,i)=>{
   const sign=i?1:-1;
   const [elbow,hand]=twoBone(arm.shoulder,add(arm.shoulder,[-sign*.166-.058*(1-u),.495*Math.cos(a)+.055,.54*Math.sin(a)+.046]),.315,.275,[sign*.45,.15,-.6]);
   Object.assign(arm,{elbow,hand,open:false,relaxed:false,handIntent:'press'});
  });
  const im=toCanvas(renderPlayer(lookFor(profile),{...native,team,kit,pose:p.name,yaw:0,elevation:5,rigOverride:p}),factory);
  ctx.drawImage(im,28,0,88,116,j*88,0,88,116);
  const pt=p.arms.map(a=>a.hand);
  hands.push([Math.round(22*(pt[0][0]+pt[1][0])),Math.round(22*pt.reduce((v,h)=>v+h[2]*.9962-h[1]*.0872,0))]);
 }
 // Six planted steps per foot. A trailing toe lifts into the swing.
 for(let f=0;f<12;f++){
  const p=rig('model_stand',profile.build,{role:'QB'});
  p.ball=null;p.headAxis=[0,.32,.947];p.headTurn=-9;
  for(let i=0;i<2;i++){
   const leg=p.legs[i],arm=p.arms[i],u=(f/12+i*.5)%1;
   const reach=u<.5?.245-.98*u:-.245*Math.cos((u-.5)*Math.PI*2);
   const rise=Math.max(0,-Math.sin(2*Math.PI*u));
   const [knee,ankle]=twoBone(leg.hip,[leg.hip[0],reach,.094+rise*.105],.451,.442,[0,1,0]);
   Object.assign(leg,{knee,ankle,footTilt:rise*16,footYaw:0});
   const [elbow,hand]=twoBone(arm.shoulder,add(arm.shoulder,[i?.051:-.051,.05-reach*.65,-.59]),.319,.306,[i?.3:-.3,-1,0]);
   Object.assign(arm,{elbow,hand,relaxed:true});
  }
  const im=toCanvas(renderPlayer(lookFor(profile),{...native,team,kit,pose:p.name,yaw:-74,elevation:7,rigOverride:p}),factory);
  ctx.drawImage(im,38,19,68,96,f%6*68,116+Math.floor(f/6)*96,68,96);
 }
 return {sheet,hands};
}
