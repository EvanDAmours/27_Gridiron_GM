// V26: football cornerback coverage-specific authored skeletal motion.
// Local +Y forward, +X left. No changes to jersey, render mesh or WR/QB poses.
import {supportHeight} from './footRig.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mod=x=>((x%1)+1)%1,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const names=(n,k)=>Array.from({length:k},(_,i)=>n+'_'+(i+1));
export const CB_POSES=[...names('cb_ready',8),...names('cb_pedal',20),...['left','right'].flatMap(d=>[...names('cb_shuffle_'+d,20),...names('cb_open_'+d,10),...names('cb_drive_'+d,10)])];
function foot(x,y,h,pitch=0,flex=0,yaw=0,bank=0){let f={footTilt:pitch,footFlex:flex,footYaw:yaw,footBank:bank,contact:h<.001,clearance:h};return {...f,target:[x,y,supportHeight(f)+h]}}
function points(keys,t){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],u=smooth((t-a[0])/(b[0]-a[0]));return a.slice(1).map((x,j)=>mix(x,b[j+1],u))}
const pivotOut=[[0,.205,-.11,.0,-5,1,9,0],[.17,.30,.13,.018,-3,0,15,2],[.34,.31,.19,0,-7,5,22,2],[.51,.28,.08,0,-13,11,29,3],[.67,.25,-.14,0,-29,19,18,1],[.82,.19,-.31,.055,-45,12,12,1],[1,.15,-.29,.13,-65,3,6,0]];
const pivotIn=[[0,.195,.14,0,-4,1,9,0],[.17,.18,.10,0,-12,6,14,0],[.34,.10,-.12,.065,-22,0,18,1],[.51,.03,-.25,.14,-37,0,28,0],[.67,.15,.02,.11,-19,0,37,0],[.82,.20,.30,.025,4,0,21,0],[1,.18,.35,0,5,0,8,0]];
const driveIn=[[0,.195,-.16,0,-5,1,8,0],[.20,.145,-.19,0,-15,8,13,1],[.36,.13,-.14,.075,-25,0,15,0],[.55,.135,.06,.15,-19,0,20,0],[.75,.19,.28,.055,6,0,14,0],[1,.16,.36,0,7,0,5,0]];
const driveOut=[[0,.19,.18,.025,6,0,10,0],[.2,.29,.24,0,4,0,16,2],[.36,.32,.13,0,-5,5,19,3],[.55,.30,-.04,0,-14,12,23,2],[.75,.21,-.30,0,-38,24,13,1],[1,.16,-.34,.09,-61,7,7,0]];
const shape=[[0,0,-.038,.80,23,0,0],[.18,-.022,-.04,.78,22,3,5],[.39,-.025,-.01,.756,21,8,16],[.58,.037,.055,.79,26,12,25],[.80,.055,.08,.827,32,8,17],[1,.01,.026,.86,33,2,6]];
const driveShape=[[0,0,-.04,.80,22,0,0],[.18,-.025,-.022,.775,23,5,7],[.38,-.018,.015,.75,25,11,16],[.58,.051,.064,.785,35,14,17],[.8,.049,.08,.83,40,9,9],[1,.01,.03,.865,36,2,1]];
export function coverageAction(name,build){
 let m=/^cb_(ready|pedal|shuffle|open|drive)(?:_(left|right))?_(\d+)$/.exec(name);if(!m)return null;
 const [,kind,side,no]=m,d=side==='right'?-1:1,i=+no-1,w=build==='power'?1.13:build==='lean'?.98:1;
 let p=mod(i/(kind==='ready'?8:20)),q=p*2*Math.PI;
 if(kind==='ready')return {kind:'cb_ready',progress:p,dir:0,hip:[0,-.075,.784+.002*Math.sin(q)],tilt:25+.35*Math.sin(q),lateral:0,twist:0,feet:[foot(-.225*w,-.055,0,-5,3,-9),foot(.225*w,.08,0,-4,3,9)],hands:[[-.27,.26,.13],[.27,.24,.12]],headTurn:0};
 if(kind==='pedal'){
  const duty=.62,feet=[-1,1].map((s,j)=>{const u=mod(p+j*.5),contact=u<duty,t=contact?u/duty:(u-duty)/(1-duty);
   // Backward travel: support foot sweeps forward in local coordinates. 
   // Short clearance and ankle rocker instead of a forward-running high knee.
   const y=contact?-.30+.60*t:.30-.60*smooth(t),h=contact?0:.088*Math.sin(Math.PI*t)**1.3;
   const pitch=contact?(-9-14*t*t):(-23+15*smooth(t)+13*Math.sin(Math.PI*t));
   return foot(s*.18*w,y,h,pitch,contact?4+17*t*t:6*(1-t),s*6,s*(contact?1.3*Math.sin(Math.PI*t):0));});
  return {kind:'cb_pedal',dir:0,progress:p,hip:[-.014*Math.cos(q-.5),-.065,.798+.008*Math.sin(2*q-.2)],tilt:23+1.15*Math.sin(2*q),twist:2.8*Math.sin(q),lateral:1.4*Math.cos(q),headTurn:-2*Math.sin(q),feet,
   hands:[-1,1].map((s,j)=>[s*(.25+.013*Math.sin(q+j*Math.PI)),.24+.083*Math.sin(q+j*Math.PI-.4),.13+.023*Math.cos(q+j*Math.PI)])};
 }
 if(kind==='shuffle'){
  const feet=[-1,1].map((s,j)=>{const u=mod(p+(s===d?0:.5)),c=u<.61,t=c?u/.61:(u-.61)/.39;
   const dx=c?.15-.30*t:-.15+.30*smooth(t),h=c?0:.073*Math.sin(Math.PI*t);
   return foot(s*.255*w+d*dx,s*.065+.022*Math.sin(q+j*Math.PI),h,c?-6:-8+15*Math.sin(Math.PI*t),c?5+6*t:0,s*9+d*5,c?d*3:0)});
  return {kind:'cb_shuffle',dir:d,progress:p,hip:[d*.025*Math.cos(q),-.066,.775+.006*Math.sin(2*q)],tilt:24,lateral:d*5,twist:d*3*Math.sin(q),headTurn:-d*2,feet,hands:[[-.29,.245,.11],[.29,.245,.11]]};
 }
 let t=clamp(i/9),isOpen=kind==='open',b=points(isOpen?shape:driveShape,t),out=isOpen?pivotOut:driveOut,inside=isOpen?pivotIn:driveIn;
 const feet=[-1,1].map(s=>{const [x,y,h,tilt,flex,yaw,bank]=points(s===-d?out:inside,t);return foot(s*x*w,y,h,tilt,flex,s*yaw,d*bank)});
 // Push from the loaded outside cleat, open inside hip, accelerate.
 return {kind:'cb_'+kind,progress:t,dir:d,hip:[b[0]*d,b[1],b[2]],tilt:b[3],lateral:b[4]*d,twist:b[5]*d,headTurn:(isOpen?22:7)*d*Math.sin(Math.PI*t),feet,plantSide:d>0?'right':'left',
  hands:[-1,1].map(s=>[s*(.265+.040*Math.sin(Math.PI*t)),.24+(s===d?-.15:.12)*Math.sin(Math.PI*t),.12+(s===d?-.04:.045)*Math.sin(Math.PI*t)])};
}
