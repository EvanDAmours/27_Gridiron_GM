// V16: manually traced landmarks on the user's original NYG Act2 run_1..6
// artwork. Coordinates are in the native cropped source PNGs, x right / y down.
// Occluded joints are artist estimates. These are pose references, not mocap.
// Each frame: pelvis, neck, near thigh/knee/ankle, far thigh/knee/ankle,
// near shoulder/elbow/wrist, far shoulder/elbow/wrist.
export const ORIGINAL_RUN=[
 {frame:'run_1',pelvis:[55,83],neck:[84,40],nearLeg:[[55,83],[78,109],[88,143]],farLeg:[[52,87],[53,112],[25,112]],nearArm:[[48,46],[29,59],[27,72]],farArm:[[83,49],[92,69],[108,61]]},
 {frame:'run_2',pelvis:[28,82],neck:[57,40],nearLeg:[[25,82],[50,105],[22,135]],farLeg:[[25,87],[25,112],[14,117]],nearArm:[[25,46],[15,58],[34,73]],farArm:[[65,49],[56,72],[73,68]]},
 {frame:'run_3',pelvis:[54,83],neck:[85,42],nearLeg:[[55,84],[78,102],[43,116]],farLeg:[[50,87],[38,118],[18,142]],nearArm:[[51,47],[30,59],[28,76]],farArm:[[84,50],[85,68],[101,61]]},
 {frame:'run_4',pelvis:[61,82],neck:[98,40],nearLeg:[[61,82],[101,98],[76,126]],farLeg:[[58,83],[46,105],[20,119]],nearArm:[[62,45],[42,58],[34,69]],farArm:[[103,47],[103,64],[119,56]]},
 {frame:'run_5',pelvis:[48,84],neck:[79,40],nearLeg:[[52,84],[73,109],[58,143]],farLeg:[[48,84],[52,113],[24,115]],nearArm:[[49,48],[33,61],[28,80]],farArm:[[89,49],[79,72],[99,70]]},
 {frame:'run_6',pelvis:[54,84],neck:[85,40],nearLeg:[[54,84],[80,105],[42,110]],farLeg:[[51,87],[35,118],[13,145]],nearArm:[[51,48],[43,60],[59,74]],farArm:[[91,49],[88,69],[106,61]]}
];
const DEG=Math.PI/180;
const angle=(a,b)=>Math.atan2((b[0]-a[0])/.95,(b[1]-a[1]))/DEG;
const angles=points=>[angle(points[0],points[1]),angle(points[1],points[2])];
export const TRACED_RUN=ORIGINAL_RUN.map(o=>({
 frame:o.frame,lean:Math.atan2((o.neck[0]-o.pelvis[0])/.95,o.pelvis[1]-o.neck[1])/DEG,
 nearLeg:angles(o.nearLeg),farLeg:angles(o.farLeg),nearArm:angles(o.nearArm),farArm:angles(o.farArm)
}));
// Use smooth monotonic cubic segments; no sine-arm loop or arbitrary
// interpolated atlas frame. 1.0 joins the same physical pose as 0.0.
export function traceInterp(rows,t,col){
 let i=0;while(i<rows.length-2&&t>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/h));
 const sec=j=>(rows[j+1][col]-rows[j][col])/(rows[j+1][0]-rows[j][0]);
 const slope=j=>{if(j===0)return sec(0);if(j===rows.length-1)return sec(j-1);const x=sec(j-1),y=sec(j);return x*y<=0?0:2*x*y/(x+y)};
 let m0=slope(i),m1=slope(i+1),u2=u*u,u3=u2*u;
 return (2*u3-3*u2+1)*a[col]+(u3-2*u2+u)*h*m0+(-2*u3+3*u2)*b[col]+(u3-u2)*h*m1;
}
// Retarget one complete leg cycle by selecting the visible limb in each source
// frame at the appropriate biomechanical stage. The originals are six separate
// illustrated poses, not sequential motion capture; the second leg uses a half
// cycle offset so the new model actually alternates its anatomical limbs.
export const STRIDE_TRACE=[
 {phase:0,frame:'run_1',limb:'nearLeg',stage:'landing'},
 {phase:.09,frame:'run_5',limb:'nearLeg',stage:'loading'},
 {phase:.16,frame:'run_2',limb:'nearLeg',stage:'midstance'},
 {phase:.29,frame:'run_3',limb:'farLeg',stage:'rear drive'},
 {phase:.43,frame:'run_4',limb:'farLeg',stage:'toe-off / flight'},
 {phase:.54,frame:'run_1',limb:'farLeg',stage:'heel recovery'},
 {phase:.67,frame:'run_6',limb:'nearLeg',stage:'knee recovery'},
 {phase:.79,frame:'run_4',limb:'nearLeg',stage:'forward swing'},
 {phase:1,frame:'run_1',limb:'nearLeg',stage:'landing'}
];
export function sourceAngles(frame,limb){return TRACED_RUN.find(r=>r.frame===frame)[limb]}
export function ankleFromTrace(frame,limb){
 const [a,b]=sourceAngles(frame,limb).map(x=>x*DEG);
 return [.435*Math.sin(a)+.420*Math.sin(b),-.435*Math.cos(a)-.420*Math.cos(b)];
}
// Source-informed continuous curves. The traced side frames form the visual
// range but do not represent equal time samples; use a periodic, opposed arm
// swing with elbow flex following the arm (rather than two independent arcs).
const meanLean=TRACED_RUN.reduce((s,k)=>s+k.lean,0)/TRACED_RUN.length;
export function referenceBody(phase,intensity=1,drive=0,build='balanced',role='WR'){
 phase=((phase%1)+1)%1;
 const q=2*Math.PI*phase,step=2*q;
 // Acceleration is a whole-body lean, not a bent neck. At steady top
 // speed the ribcage comes up slightly as the athlete opens their stride.
 const lean=meanLean-6.0+1.65*Math.cos(step-.73)-(1-intensity)*23+drive*17-Math.max(0,intensity-1)*75+(build==='power'?5:build==='lean'?-1:0)+(role==='OL'||role==='DL'?3:0);
 const hip=.833-.026*Math.cos(step-1.40)+(1-intensity)*.062;
 // Right hip leads on right contact; thorax counter-rotates slightly later
 // as load moves through the trunk. Keep ball carriers' grip independent.
 const twist=(11.0+1.5*drive)*Math.cos(q-.34)+.65*Math.sin(2*q-.3);
 const lateral=2.65*Math.cos(q-.72);
 return {lean,hip,twist,lateral,
  shift:.012*Math.cos(step-.75),hipTwist:3.4*Math.cos(q+.12)};
}
export function referenceArm(phase,intensity=1,drive=0,build='balanced',role='WR'){
 phase=((phase%1)+1)%1;
 const q=2*Math.PI*phase;
 // Opposite arm accompanies the loaded leg. The shoulder drives the
 // humerus; elbow changes continuously and wrist trails instead of pumping.
 const u=-11.5-(37+7*drive)*Math.cos(q+.18)+5.4*Math.sin(2*q-.48);
 const flex=78-20*Math.cos(q-.44)+6*Math.sin(2*q+.36)-3.5*drive*Math.cos(q);
 const power=build==='power',upper=u*(.74+.26*intensity)*(power?.73:1),elbow=flex*(.94+.06*intensity)+(power?6:0)+(role==='QB'?3:0);
 const wrist=-5+8*Math.sin(q-.72)+2*Math.cos(2*q+.22);
 return [upper,upper+elbow,wrist];

}

// Cubic interpolation with specified boundary tangents; position and
// velocity remain continuous across stance-to-swing and swing-to-stance.
export function strideInterp(rows,t,col,startSlope=0,endSlope=0){
 let i=0;while(i<rows.length-2&&t>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/h));
 const sec=j=>(rows[j+1][col]-rows[j][col])/(rows[j+1][0]-rows[j][0]);
 const slope=j=>{if(j===0)return startSlope;if(j===rows.length-1)return endSlope;const x=sec(j-1),y=sec(j);return x*y<=0?0:2*x*y/(x+y)};
 const u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a[col]+(u3-2*u2+u)*h*slope(i)+(-2*u3+3*u2)*b[col]+(u3-u2)*h*slope(i+1);
}

// The source's run_6 shows ~135 degrees of knee flexion, and run_4 has
// a 69-degree forward thigh. V16 stages these separately: rear-leg fold
// first, knee transport second, lower-leg extension last. Joint angles
// are drawn in the sagittal plane, not a synthetic measured EMG signal.
const RECOVERY=[
 [.365,-4,48],[.405,-19,66],[.455,-11,108],[.515,8,130],
 [.575,28,133],[.635,46,125],[.695,58,113],[.745,62,85],
 [.805,58,55],[.865,50,30],[.925,42,18],[1,38,23]
];
const smooth5=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(u*(6*u-15)+10)};
export function recoveryAngles(phase,intensity,drive=0,build='balanced'){
 const hip=traceInterp(RECOVERY,phase,1),flex=traceInterp(RECOVERY,phase,2);
 return {thigh:(hip-(hip<0?drive*3:drive*4))*(hip>0?(.70+.30*intensity)*(build==='power'?.82:1):(.82+.18*intensity)),
   flex:Math.max(0,Math.min(141,flex*(.40+.60*intensity)*(build==='power'?.88:1))),
   weight:smooth5((phase-.365)/.085)*smooth5((.985-phase)/.165),
   hamstring:.86*Math.exp(-(((phase-.525)/.12)**2))+.38*Math.exp(-(((phase-.92)/.075)**2))};
}
// Cervical spine is pitched between the torso and the stable gaze. The
// helmet's skull axis no longer simply fades to vertical. Tiny synchronized
// head compensation is intentional, not an independently bobbing head.
export function cervicalMotion(phase,intensity,torsoLean,rootZ,drive=0){
 const q=4*Math.PI*phase;
 // A head does not independently bob in sync with the chest. The neck
 // subtly extends as the runner accepts weight, flexes on the rise, and
 // compensates for upper-body pitch. Skull/gaze remains near horizontal.
 const typical=drive?.85:.868+(1-intensity)*.026;
 const compensate=Math.max(-6,Math.min(6,(rootZ-typical)*125));
 return {neckPitch:torsoLean*.55+6.5+compensate,
  headPitch:10.4+2.2*intensity+.22*Math.sin(q-.35),
  roll:.22*Math.sin(2*Math.PI*phase-.15)};
}

const pulse=(phase,c,w)=>Math.exp(-(((phase-c)/w)**2));
export function muscleCoordination(phase,intensity,drive,contact,load=0,push=0){
 const p=((phase%1)+1)%1,active=.72+.28*intensity,limit=x=>Math.max(0,Math.min(1,x));
 // Eccentric terminal-swing braking, glute/quad load acceptance, calf late
 // stance propulsion and hamstring-led heel recovery. No simulated EMG.
 const terminal=pulse(p,.94,.075),recovery=pulse(p,.52,.13);
 return {glute:limit(active*(contact?(.20+.58*load+.28*push+.13*drive):.12+.58*terminal)),
   quad:limit(active*(contact?.22+.72*load:.13+.48*pulse(p,.79,.11))),
   hamstring:limit(active*(contact?.22+.32*load+.17*push:.15+.63*recovery+.56*terminal)),
   calf:limit(active*(contact?.12+.85*push:.12+.12*recovery))};
}
