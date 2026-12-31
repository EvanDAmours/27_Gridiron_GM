// V25 authored football-specific contact sequences. Local +Y = forward,
// +X = athlete's left. Positions are model metres, not measured mocap.
import {supportHeight} from './footRig.js';
import {traceInterp} from './referenceMotion.js';
const mod=p=>((p%1)+1)%1,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const footballNames=(base,n=8)=>Array.from({length:n},(_,i)=>base+'_'+(i+1));
export const FOOTBALL_POSES=[...['left','right'].flatMap(d=>[...footballNames('routecut_'+d),...footballNames('routecut_ball_'+d),...footballNames('hipturn_'+d),...footballNames('shuffle_'+d,12)]),...footballNames('brakestep'),...footballNames('brakestep_ball')];
const sample=(keys,t)=>Array.from({length:keys[0].length-1},(_,i)=>traceInterp(keys,t,i+1));
function foot(x,y,clearance,tilt=0,flex=0,yaw=0,bank=0){
 const f={footTilt:tilt,footFlex:flex,footYaw:yaw,footBank:bank,contact:clearance<.0001,clearance};
 return {...f,target:[x,y,supportHeight(f)+clearance]};
}
// Gather: sink; outside cleat plants; hips load then open; inside leg
// reaches into the new route. Two consecutive planted stages preserve
// one outside support; actual turf locking is provided by PlantLock.
const CUT_BODY=[
 [0,0,-.015,.865,26,0,0], [.14,-.012,-.019,.832,27,4,3],
 [.29,-.018,-.005,.770,23,15,8],[.43,.025,.040,.756,25,22,13],
 [.57,.072,.092,.788,33,19,17],[.72,.065,.079,.829,37,13,11],
 [1,.012,.008,.855,33,4,2]
];
// Foot data: lateral distance, fore/aft, clearance, pitch, flex, yaw, bank.
const OUT=[
 [0,.19,.29,.055,5,0,3,0],[.14,.29,.32,.035,7,0,6,0],
 [.29,.33,.25,0,1,0,13,0],[.43,.32,.045,0,-2,0,19,1],
 [.57,.30,-.15,0,-22,18,24,1],[.72,.27,-.32,.035,-42,24,17,2],
 [1,.17,-.27,.16,-68,7,9,0]
];
const IN=[
 [0,.14,-.24,0,-12,7,5,0],[.14,.12,-.20,0,-23,13,9,0],
 [.29,.13,-.17,.055,-24,6,12,0],[.43,.08,-.14,.14,-35,1,14,0],
 [.57,.19,.14,.16,-20,0,22,0],[.72,.23,.31,.075,3,0,21,0],
 [1,.19,.30,0,4,0,12,0]
];
const BRAKE_BODY=[
 [0,0,0,.855,31,0,0],[.16,-.012,-.045,.812,19,2,2],
 [.32,-.025,-.085,.760,11,3,2],[.46,-.014,-.045,.766,8,2,1],
 [.62,.018,.015,.818,8,-2,-2],[.78,.015,.008,.872,5,-1,-1],
 [1,0,0,.917,3,0,0]
];
const BRAKE_A=[
 [0,.12,.32,.045,6,0,4,0],[.16,.16,.40,0,10,0,5,0],
 [.32,.19,.30,0,2,0,7,0],[.46,.18,.13,0,-3,0,8,0],
 [.62,.17,-.08,0,-7,4,8,0],[.78,.16,-.10,0,0,0,8,0],[1,.16,-.05,0,0,0,8,0]
];
const BRAKE_B=[
 [0,.12,-.34,0,-33,20,3,0],[.16,.15,-.30,.065,-42,15,4,0],
 [.32,.17,-.08,.12,-14,1,6,0],[.46,.17,.17,.055,5,0,7,0],
 [.62,.18,.22,0,3,0,8,0],[.78,.18,.14,0,0,0,8,0],[1,.16,.08,0,0,0,8,0]
];
function convert(k,t,side,dir,build){
 const [x,y,h,p,f,ya,b]=sample(k,t),w=build==='power'?1.09:build==='lean'?.95:1;
 return foot(side*x*w,y,h,p,f,dir*ya,dir*b);
}
export function footballAction(name,build){
 let m=/^(routecut|cut|hipturn|shuffle|brakestep)(?:_(ball))?(?:_(left|right))?_(\d+)$/.exec(name);
 if(m){
  const [,kind,ball,d,num]=m,dir=d==='right'?-1:1,k=Number(num)-1,n=kind==='cut'?4:kind==='shuffle'?12:8,t=clamp(k/(n-1));
  if(kind==='routecut'||kind==='cut'||kind==='hipturn'){
   const [x,y,z,tilt,lean,twist]=sample(CUT_BODY,t),turn=kind==='hipturn';
   return {kind:'cut',progress:t,dir,ball:!!ball,hip:[dir*x,y,z],tilt:turn?tilt-8:tilt,lateral:dir*lean,twist:dir*(twist+(turn?9*Math.sin(Math.PI*t):0)),headTurn:dir*(turn?13:5)*Math.sin(Math.PI*t),
    feet:[-1,1].map(s=>convert(s===-dir?OUT:IN,t,s,dir,build)),armSpread:.04+.07*Math.sin(Math.PI*t),plantSide:dir>0?'right':'left'};
  }
  if(kind==='brakestep'){
   const [x,y,z,tilt,lateral,twist]=sample(BRAKE_BODY,t);
   return {kind:'brake',progress:t,dir:1,ball:!!ball,hip:[x,y,z],tilt,lateral,twist,headTurn:-twist*.7,
    feet:[convert(BRAKE_A,t,-1,-1,build),convert(BRAKE_B,t,1,1,build)],armSpread:.045+.08*Math.sin(Math.PI*t)};
  }
  // Coverage shuffle: feet move laterally in alternating short steps,
  // never cross the midline. Torso keeps facing the receiver.
  const p=mod(k/12),q=p*2*Math.PI,w=build==='power'?.23:.195;
  const feet=[-1,1].map(s=>{
   const u=mod(p+(s===dir?0:.5)),contact=u<.58,local=contact?u/.58:(u-.58)/.42,
    offset=contact?.11-.22*local:-.11+.22*smooth(local),h=contact?0:.093*Math.sin(Math.PI*local);
   return foot(s*w+dir*offset,.065*s,h,contact?0:8*Math.sin(Math.PI*local),0,s*8,0);
  });
  return {kind:'shuffle',progress:p,dir,hip:[dir*.028*Math.cos(q),-.036,.815-.013*Math.cos(2*q)],tilt:17,lateral:dir*4,twist:dir*2*Math.cos(q),feet,armSpread:.02};
 }
 m=/^(backfluid|backpedal)_(\d+)$/.exec(name);
 if(m){
  const p=mod((Number(m[2])-1)/(m[1]==='backfluid'?8:4)),q=p*2*Math.PI;
  const feet=[-1,1].map(s=>{const u=mod(p+(s===1?.5:0)),contact=u<.53,t=contact?u/.53:(u-.53)/.47;
   // Forefeet push in front of the hips while body travels backward.
   const y=contact?-.245+.49*t:.245-.49*smooth(t),h=contact?0:.12*Math.sin(Math.PI*t);
   return foot(s*(build==='power'?.19:.16),y,h,contact?-8*Math.sin(Math.PI*t):4-14*Math.sin(Math.PI*t),contact?9*Math.sin(Math.PI*t):0,s*6,0);
  });
  return {kind:'backpedal',progress:p,dir:0,hip:[-.022*Math.cos(q-.4),-.041,.809-.012*Math.cos(2*q-.5)],tilt:15,lateral:1.6*Math.cos(q-.4),twist:4*Math.cos(q-.65),feet,armSpread:.035};
 }
 return null;
}
