import {ankleFromTrace,traceInterp,strideInterp} from './referenceMotion.js';
// Independent ankle pitch (toe up/down), yaw (toe direction), and bank.
// All dimensions are in metres. The same support geometry drives the rig and
// cleat mesh, so heel/toe contact is not estimated from the shin angle.
const DEG=Math.PI/180;
export const FOOT_PROFILE=[[-.086,.028,-.081,-.010],[-.070,.041,-.086,.009],[-.041,.047,-.087,.026],[-.004,.051,-.088,.029],[.035,.056,-.088,.019],[.081,.059,-.088,-.009],[.129,.059,-.086,-.023],[.166,.051,-.084,-.025],[.193,.034,-.081,-.034],[.205,.012,-.078,-.045]];
const plus=(a,b)=>a.length===3?[a[0]+b[0],a[1]+b[1],a[2]+b[2]]:a.map((x,i)=>x+b[i]),times=(a,k)=>a.length===3?[a[0]*k,a[1]*k,a[2]*k]:a.map(x=>x*k);
export function footBasis({footTilt=0,footYaw=0,footBank=0,basisOverride=null}={}){
 if(basisOverride)return basisOverride;
 const t=footTilt*DEG,y=footYaw*DEG,b=footBank*DEG;
 const F=[Math.sin(y)*Math.cos(t),Math.cos(y)*Math.cos(t),Math.sin(t)];
 const U0=[-Math.sin(y)*Math.sin(t),-Math.cos(y)*Math.sin(t),Math.cos(t)];
 const X0=[Math.cos(y),-Math.sin(y),0];
 const X=plus(times(X0,Math.cos(b)),times(U0,Math.sin(b))),U=plus(times(U0,Math.cos(b)),times(X0,-Math.sin(b)));
 return {X,F,U};
}
// Flex the forefoot about the metatarsal region. Positive flex raises the toe
// relative to the sole as the heel rolls up. Not a rotation of the entire shin.
export function footFlexPoint(y,z,flex=0){
 if(y<=.087||!flex)return [y,z];
 const u=Math.max(0,Math.min(1,(y-.087)/.056)),a=flex*DEG*u*u*(3-2*u),dy=y-.105,dz=z+.083;
 return [.105+dy*Math.cos(a)-dz*Math.sin(a),-.083+dy*Math.sin(a)+dz*Math.cos(a)];
}
export function footPoint(l,x,y,z,origin=l.ankle||[0,0,0]){
 const {X,F,U}=footBasis(l),[fy,fz]=footFlexPoint(y,z,l.footFlex);
 return plus(origin,plus(plus(times(X,x),times(F,fy)),times(U,fz)));
}
export function soleSupportPoints(){
 const points=[];
 for(const [y,w,b,t] of FOOT_PROFILE){for(const [x,z] of [[-w*.74,b],[w*.74,b],[-w,b+.010],[w,b+.010],[-w,b+.031],[w,b+.031],[0,t]])points.push([x,y,z])}
 for(const y of [-.045,.124])for(const s of [-1,1])for(const dx of [-.014,.014])for(const dy of [-.012,.012])points.push([s*.037+dx,y+dy,-.092]);
 return points;
}
const SUPPORT=soleSupportPoints();
export function footContactPoint(l){
 const pts=SUPPORT.map(p=>footPoint(l,...p)),z=Math.min(...pts.map(p=>p[2]));
 const lowest=pts.filter(p=>p[2]<z+.004);return lowest.reduce((a,p)=>plus(a,times(p,1/lowest.length)),[0,0,0]);
}
export function supportHeight(l){
 const {X,F,U}=footBasis(l);let min=Infinity;
 for(const [x,y,z] of SUPPORT){const [fy,fz]=footFlexPoint(y,z,l.footFlex);min=Math.min(min,x*X[2]+fy*F[2]+fz*U[2])}
 return -min;
}
// V16: continuous heel/forefoot rocker. The position of the *actual*
// lowest cleat point is used when integrating the roll, including the toe
// hinge and stud contact. Each fixed support point is stationary against turf
// under calibrated linear travel, rather than a fictitious fixed joint.
export const DUTY=.365;
// V22: restore the longer source-informed stride. Horizontal planting
// travel drives actual cadence, not just an animation playback multiplier.
export const STRIDE_SUPPORT=.98;
export const buildStride=(build)=>build==='power'?.80:build==='lean'?1.02:1;
export const supportDistance=(intensity=1,drive=0,build)=>STRIDE_SUPPORT*intensity*(1-.09*drive)*buildStride(build);
const landing=ankleFromTrace('run_1','nearLeg')[0]-.008;
export const landingReach=(intensity=1,drive=0,build)=>(landing*intensity-.065*drive)*buildStride(build);
// Progressive dorsiflexion as the shin loads, late heel rise and then
// rapid plantarflexion. Forefoot bends under load before releasing in swing.
const pitchKeys=[[0,7,0],[.035,1,0],[.075,-2,0],[.145,-3,0],[.200,-8,2],[.245,-18,10],[.290,-35,25],[.330,-53,38],[DUTY,-68,42]];
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
const STANCE_SAMPLES=256;
function stanceAngles(p,side,intensity){
 // Keep the jogging gait less extreme while maintaining a real toe-off.
 const footTilt=traceInterp(pitchKeys,p,1)*(0.82+.18*intensity);
 const footFlex=strideInterp(pitchKeys,p,2,0,0)*(.74+.26*intensity);
 return {footTilt,footFlex,footYaw:side*3.5,footBank:side*(1.6*Math.cos(Math.PI*p/DUTY)),contact:true,phase:p,clearance:0};
}
export function lowestLocalPoint(foot){
 let z=Infinity,chosen=SUPPORT[0];
 for(const p of SUPPORT){const z0=footPoint(foot,...p,[0,0,0])[2];if(z0<z){z=z0;chosen=p}}
 return chosen;
}
const rockerCache=new Map();
function rocker(side,intensity){
 const key=side+':'+intensity;if(rockerCache.has(key))return rockerCache.get(key);
 const points=[[0,0]],d=DUTY/STANCE_SAMPLES;
 for(let i=1;i<=STANCE_SAMPLES;i++){
  const a=stanceAngles((i-1)*d,side,intensity),b=stanceAngles(i*d,side,intensity);
  const local=lowestLocalPoint(stanceAngles((i-.5)*d,side,intensity));
  const A=footPoint(a,...local,[0,0,0]),B=footPoint(b,...local,[0,0,0]),old=points[i-1];
  points.push([old[0]+A[0]-B[0],old[1]+A[1]-B[1]]);
 }
 rockerCache.set(key,points);return points;
}
function stance(p,side,intensity,drive=0,build){
 const f=stanceAngles(p,side,intensity),R=rocker(side,intensity),n=p/DUTY*STANCE_SAMPLES,j=Math.min(STANCE_SAMPLES-1,Math.floor(n)),u=n-j;
 const corr=R[j].map((x,k)=>x+(R[j+1][k]-x)*u);
 return {...f,rockX:corr[0],y:landingReach(intensity,drive,build)-supportDistance(intensity,drive,build)*p/DUTY+corr[1]};
}
export function strideFoot(phase,side,build='balanced',intensity=1,drive=0){
 phase=((phase%1)+1)%1;
 const end=stance(DUTY,side,intensity,drive,build),start=stance(0,side,intensity,drive,build);let foot,y,rockX=0;
 if(phase<=DUTY){foot=stance(phase,side,intensity,drive,build);y=foot.y;rockX=foot.rockX;}
 else {
  const eps=.0001,leaveSlope=(end.y-stance(DUTY-eps,side,intensity,drive,build).y)/eps,landSlope=(stance(eps,side,intensity,drive,build).y-start.y)/eps;
  // Keep the measured rearward drive, then fold below the hamstring and
  // extend naturally before landing. At the seam the foot is already moving
  // backwards relative to the pelvis, matching the next planted stride.
  const reach=landingReach(intensity,drive,build);
  const keys=[
   [DUTY,end.y,0,end.footTilt,end.footFlex,113],
   [.405,end.y-.082*intensity,.042,-88,22,122],
   [.435,end.y-.095*intensity,.087,-100,9,113],
   [.515,-.33*intensity-.025*drive,.194,-113,0,101],
   [.615,-.17*intensity,.222,-102,0,94],
   [.710,.065*intensity,.183,-78,0,85],
   [.795,reach*.79,.112,-31,0,87],
   [.865,reach+.062*intensity,.068,-4,0,94],
   [.920,reach+.081*intensity,.031,8,0,101],
   [.958,reach+.056*intensity,.012,9,0,101],
   [1,reach,0,start.footTilt,0,100]
  ];
  y=strideInterp(keys,phase,1,leaveSlope,landSlope);
  const contactBlend=smooth((phase-DUTY)/.065)*smooth((1-phase)/.075);
  const q=(phase-DUTY)/(1-DUTY);
  rockX=end.rockX*(1-smooth(q));
  foot={footTilt:strideInterp(keys,phase,3,(end.footTilt-stance(DUTY-eps,side,intensity,drive,build).footTilt)/eps,(stance(eps,side,intensity,drive,build).footTilt-start.footTilt)/eps),footFlex:Math.max(0,strideInterp(keys,phase,4,0,0)),footYaw:side*3.5,footBank:side*(-1.6+3.2*smooth(q)),contact:false,phase,clearance:Math.max(0,strideInterp(keys,phase,2)),ankleAngle:traceInterp(keys,phase,5),jointBlend:contactBlend};
 }
 foot.clearance*=(.42+.58*intensity)*(build==='power'?.84:1);
 const width=build==='power'?.136:build==='lean'?.098:.114;
 return {...foot,target:[side*width+rockX,y,supportHeight(foot)+foot.clearance]};
}
// Separate gather/plant/pivot/exit poses. An athlete cutting left (+1) plants
// the right/outside foot; a right cut plants the left/outside foot.
const CUT=[
 {hip:.875,lean:5,tilt:22,twist:7,out:[.26,.24,7,0,0,0],inside:[.14,-.19,-15,.06,4,0]},
 {hip:.795,lean:13,tilt:28,twist:13,out:[.34,.18,1,0,0,8],inside:[.12,-.18,-22,.115,9,0]},
 {hip:.825,lean:19,tilt:32,twist:18,out:[.34,-.10,-26,0,17,10],inside:[.22,.27,10,.15,0,0]},
 {hip:.865,lean:11,tilt:31,twist:9,out:[.26,-.38,-43,.045,25,5],inside:[.18,.36,4,0,0,0]}
];
export function cutFoot(stage,dir,side,build){
 const def=CUT[stage],outside=side===-dir,vals=outside?def.out:def.inside;
 const [x,y,footTilt,clearance,footFlex,bank]=vals;
 const foot={footTilt,footFlex,footYaw:outside?dir*18:dir*9,footBank:outside?dir*bank:0,contact:clearance===0,clearance,phase:stage/4};
 return {...foot,target:[side*x*(build==='power'?1.07:1),y,supportHeight(foot)+clearance]};
}
export const cutBody=stage=>CUT[stage];
