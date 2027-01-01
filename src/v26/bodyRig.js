// Articulated trunk centerline and local cross-section frames. Keep the
// anatomical pelvic pivot, limb lengths and planting solver. All motion occurs
// in body space, never through sprite scaling or crossfading.
/* (3-vectors take the unrolled path: same arithmetic, in the same order, as the general one) */
const add=(a,b)=>a.length===3?[a[0]+b[0],a[1]+b[1],a[2]+b[2]]:a.map((n,i)=>n+b[i]),sub=(a,b)=>a.length===3?[a[0]-b[0],a[1]-b[1],a[2]-b[2]]:a.map((n,i)=>n-b[i]),mul=(a,k)=>a.length===3?[a[0]*k,a[1]*k,a[2]*k]:a.map(n=>n*k);
const dot=(a,b)=>a.length===3?0+a[0]*b[0]+a[1]*b[1]+a[2]*b[2]:a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/((a.length===3?Math.hypot(a[0],a[1],a[2]):Math.hypot(...a))||1)),deg=a=>a*Math.PI/180;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
/**
 * C1 spine centreline: pelvis/waist fixed, lumbar curve carries load,
 * thoracic extension opens the chest, and the shoulder girdle counter-rotates.
 * Values are deliberately small (centimetres or degrees) for arcade scale.
 */
export function articulatedTrunk({root,HU,HX,HF,X,F,up,width,breath,tilt,twist,phase,run,cut,accel=0,activity,name}){
 const q=phase*2*Math.PI,drive=run?1:cut?.82:activity?.kind==='walk'?.54:Math.abs(tilt)>65?.30:.44;
 // Sacral segment rooted at femoral-head midpoint. Integrated, unit-length
 // tangent field: pelvis and jersey share the exact same local axis at belt.
 // The lumbar section gradually acquires thorax pitch, roll and shoulder yaw.
 const belt=.079,thorax=.315;
 const smoother=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
 function axes(z){
  const u=clamp((z-belt)/(thorax-belt)),k=smoother(u),a=clamp((z-.15)/.36);
  // A shallow S curve, without a crease or a compressed belly.
  const lumbar=Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)**2;
  const upper=Math.sin(Math.PI*a)**2;
  const sag=(run?.042:.030)*drive*lumbar-.025*drive*upper;
  const U=norm(add(add(mul(HU,1-k),mul(up,k)),mul(F,sag)));
  const A0=norm(add(mul(HX,1-k),mul(X,k))),A=norm(sub(A0,mul(U,dot(A0,U)))),B=norm(cross(U,A));
  // Small thoracic counter-rotation is layered after progressive lumbar yaw.
  const w=deg((run?twist*.105:twist*.06)*upper),X1=norm(add(mul(A,Math.cos(w)),mul(B,Math.sin(w)))),F1=norm(cross(U,X1));
  return {U,X:X1,F:F1};
 }
 // Integral of the unit centerline tangent. Lookup nodes at 1-cm spacing
 // plus an exact residual integration; constant anatomical arc length.
 const step=.01,centers=[root.slice()];
 for(let i=1;i<=86;i++)centers.push(add(centers[i-1],mul(axes((i-.5)*step).U,step)));
 function section(z){
  const f=axes(z);
  let C;
  if(z<=0)C=add(root,mul(HU,z));
  else if(z>=.86)C=add(centers.at(-1),mul(axes(.86).U,z-.86));
  else {const i=Math.min(85,Math.floor(z/step)),d=z-i*step;C=add(centers[i],mul(axes(i*step+d/2).U,d))}
  return {C,...f};
 }
 function loc(x,y,z){
  const {C,X:A,F:B,U}=section(z),chest=clamp((z-.15)/.27),rise=.006*breath*chest,expand=1+.014*breath*chest;
  return add(C,add(add(mul(A,x*width*expand),mul(B,y*expand)),mul(U,rise)));
 }
 function shoulder(i){
  const sign=i?1:-1,armPhase=q+i*Math.PI;
  // Small scapular protraction/retraction accompanying the arm drive. On
  // throwing/catching, the raised shoulder follows the arm, not the helmet.
  // Scapula moves opposite the loaded hip, without shrugging. The elbow
  // phase leads the wrist and the low shoulder position relaxes the runner.
  let slide=run?(.018+.006*accel)*Math.cos(armPhase-.40)*-1:0,elev=run?-.012+.003*Math.cos(armPhase-.74):0;
  if(name==='throw_windup'){slide=i===0?-.014:.012;elev=i===0?.012:.005}
  if(name==='throw_release'){slide=i===0?.018:-.009;elev=i===0?.009:0}
  if(name==='catch_high'||name==='td_dance_1'){slide=.015;elev=.018}
  if(name==='block_engaged'){slide=.017;elev=.004}
  return loc(sign*.225,slide,.417+elev);
 }
 return {loc,shoulder,section};
}
export function flexion(a,b){return Math.acos(clamp(dot(norm(a),norm(b)),-1,1));}
export function jointLoads(p,l){
 const D=norm(sub(l.knee,l.hip)),S=norm(sub(l.ankle,l.knee)),knee=flexion(D,S),hip=flexion(D,mul(p.HU,-1)),ankle=Math.max(0,Math.min(1,(-l.footTilt+12)/86)),stance=l.contact===true?1:l.contact===false?0:.5;
 const m=l.muscles;
 return {knee,hip,ankle,stance,
  glute:m?.glute??clamp(.25+Math.sin(hip)*.35),quad:m?.quad??clamp(.35+.33*stance),
  hamstring:m?.hamstring??clamp((l.hamstring||0)*.7+Math.sin(knee*.5)*.38),
  calf:m?.calf??clamp(l.drive!==undefined?(.18*ankle+.82*l.drive):ankle*(.45+.55*stance))};
}
export function armLoads(r){
 const U=norm(sub(r.elbow,r.shoulder)),A=norm(sub(r.hand,r.elbow)),flex=flexion(U,A);
 const act=r.relaxed?.42+.40*(r.activation??.3):1;return {flex,biceps:act*smooth(flex/2.05),triceps:act*smooth(1-flex/1.95)};
}
