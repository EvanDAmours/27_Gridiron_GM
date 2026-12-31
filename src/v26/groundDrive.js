// V20: phase-conditioned load acceptance and extension. It is a kinematic,
// contact-driven gait, not a rigid-body/force-plate or physiology simulation.
// Use the real planted cleat target and desired knee bend to determine root
// height. The original stance rocker remains the ground constraint.
import {anatomicalPelvis} from './pelvis.js';
import {strideFoot,DUTY} from './footRig.js';
import {referenceBody,traceInterp} from './referenceMotion.js';
const rad=Math.PI/180;
const mod=(v,n)=>((v%n)+n)%n;
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rot=(x,y,a)=>x.map((v,i)=>v*Math.cos(a)+y[i]*Math.sin(a));
export const LOAD_KEYS=[
 // phase, prescribed knee bend (deg), normalized load proxy, ankle drive proxy
 [0,23,.02,0],[.035,39,.56,.02],[.082,51,1,.04],[.127,48,.86,.10],
 [.18,42,.68,.24],[.225,37,.62,.51],[.275,30,.73,.82],[.318,23,.58,1],
 [DUTY,9,0,.12]
];
export function pelvisFrame(phase,tilt,twist){
 return anatomicalPelvis(phase,tilt,twist,{run:true});
}
function planar(phase,intensity,build,accel=0,role='WR'){
 const p=mod(phase,1),q=p*2*Math.PI,body=referenceBody(p,intensity,accel,build,role);
 // Shift over the current support side; the opposite shoulder counters.
 // Horizontal world motion is carried by the gameplay controller, not here.
 const span=build==='power'?.034:build==='lean'?.026:.030;
 // Transfer onto support *before* peak loading rather than drifting late.
 // This creates a small but purposeful lateral pelvis path; planted cleat
 // world trajectory remains unchanged. Longitudinal shift leads toe-off.
 const x=-span*Math.cos(q-.74),y=-.015*Math.cos(2*q-.32)+.005*Math.sin(2*q-.25);
 return {x,y,body};
}
function geometricHeight(phase,side,p,build,intensity,width,accel=0,role='WR'){
 const {x,y,body}=planar(phase,intensity,build,accel,role),{HX}=pelvisFrame(phase,body.lean,body.twist),f=strideFoot(p,side,build,intensity,accel);
 const link=HX.map(v=>v*side*.103*width),dx=f.target[0]-x-link[0],dy=f.target[1]-y-link[1];
 const flex=traceInterp(LOAD_KEYS,p,1)+(1-intensity)*12+4*accel;
 const R2=.435**2+.420**2+2*.435*.420*Math.cos(flex*rad);
 return f.target[2]-link[2]+Math.sqrt(Math.max(.04,R2-dx*dx-dy*dy));
}
function stanceHeight(phase,side,p,build,intensity,width,accel=0,role='WR'){
 const z=geometricHeight(phase,side,p,build,intensity,width,accel,role);
 // Shape the entire center-of-mass envelope relative to actual touchdown
 // geometry. A longer reach must not make the athlete rise on landing.
 const touchdown=geometricHeight(phase-p,side,0,build,intensity,width,accel,role);
 const start=Math.min(touchdown+.002,accel?.852:.894);
 // Absorb/contact then rise smoothly through extension. Slightly lower
 // apex reduces the pogo-like rise before flight without losing reach.
 const offset=traceInterp([[0,0],[.035,-.014],[.078,-.022],[.12,-.003],[.18,.032],[.255,.057],[DUTY,.064]],p,1);
 const cap=Math.min(.925,start+offset),d=z-cap;
 return .5*(z+cap-Math.sqrt(d*d+.005**2));
}
export function groundDrive(phase,build,intensity,width,accel=0,role='WR'){
 phase=mod(phase,1);
 const side=phase<.5?-1:1,start=side<0?0:.5,q=phase-start,plan=planar(phase,intensity,build,accel,role);
 let z,stage,load=0,drive=0;
 if(q<=DUTY){
  z=stanceHeight(phase,side,q,build,intensity,width,accel,role);
  stage=q<.045?'CONTACT':q<.145?'LOAD':q<.235?'MIDSTANCE':'PUSH-OFF';
  load=traceInterp(LOAD_KEYS,q,2);drive=traceInterp(LOAD_KEYS,q,3);
 }else{
  // Hermite flight bridge joins the actual toe-off and next landing heights.
  // Match velocity at both ends so hips neither teleport nor bounce on contact.
  const t=(q-DUTY)/(.5-DUTY),h=.5-DUTY,eps=.0005,
   A=stanceHeight(start+DUTY,side,DUTY,build,intensity,width,accel,role),
   B=stanceHeight(start+.5,-side,0,build,intensity,width,accel,role),
   m0=(A-stanceHeight(start+DUTY-eps,side,DUTY-eps,build,intensity,width,accel,role))/eps,
   m1=(stanceHeight(start+.5+eps,-side,eps,build,intensity,width,accel,role)-B)/eps,
   u2=t*t,u3=u2*t;
  z=(2*u3-3*u2+1)*A+(u3-2*u2+t)*h*m0+(-2*u3+3*u2)*B+(u3-u2)*h*m1;
  // A small smooth flight apex; zero position/velocity at the boundaries.
  z+=.012*intensity*Math.sin(Math.PI*t)**2;
  stage='FLIGHT';
 }
 return {hip:[plan.x,plan.y,z],stage,load,drive,side:stage==='FLIGHT'?null:side};
}
