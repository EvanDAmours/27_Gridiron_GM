// V21: one anatomical hip / sacral coordinate frame for gait and rendering.
// +Y forward, +Z up; +X left. Angles are art-directed, not mocap.
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(a,b)=>a.length===3?0+a[0]*b[0]+a[1]*b[1]+a[2]*b[2]:a.reduce((n,x,i)=>n+x*b[i],0);
const scale=(a,s)=>a.map(x=>x*s);
const add=(a,b)=>a.length===3?[a[0]+b[0],a[1]+b[1],a[2]+b[2]]:a.map((v,i)=>v+b[i]);
const norm=a=>scale(a,1/((a.length===3?Math.hypot(a[0],a[1],a[2]):Math.hypot(...a))||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function anatomicalPelvis(phase,tilt,twist,{run=false,cut=false,lateralLean=0}={}){
 // Pelvis accompanies the trunk's whole-body lean, while leaving a modest
 // independent lumbosacral angle. The run phase only rocks by ~1.5 degrees.
 const q=phase*2*Math.PI;
 const pitch=clamp(tilt*(run?.80:cut?.77:.74)+(run?1.45*Math.sin(2*q-.42):0),-9,run?42:cut?43:53);
 // Pelvic rotation leads the chest; the unsupported hip drops modestly
 // on loading while the upper trunk leans toward the supporting leg.
 const roll=run?2.75*Math.cos(q-.67):lateralLean*.67;
 const yaw=run?(-.48*twist-1.9*Math.sin(q+.15)):-twist*.24;
 const HU=norm([Math.sin(roll*rad),Math.sin(pitch*rad)*Math.cos(roll*rad),Math.cos(pitch*rad)*Math.cos(roll*rad)]);
 const PF=norm([0,HU[2],-HU[1]]),PX=norm(cross(PF,HU));
 const HX=norm(add(scale(PX,Math.cos(yaw*rad)),scale(PF,Math.sin(yaw*rad)))),HF=norm(cross(HU,HX));
 return {HU,HX,HF,pitch,roll,yaw};
}
