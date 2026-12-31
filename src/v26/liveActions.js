// Original, deterministic authored micro-motion and action trajectories.
// Coordinates are body-local meters, time in normalized clip units.
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const lerp=(a,b,t)=>typeof a==='number'?a+(b-a)*t:a.map((x,i)=>lerp(x,b[i],t));
const sample=(arr,u)=>{u=clamp(u);let i=1;while(i<arr.length-1&&arr[i][0]<u)i++;const a=arr[i-1],b=arr[i];return lerp(a.slice(1),b.slice(1),smooth((u-a[0])/(b[0]-a[0])))};
// hip x/y/z, chest lean, twist (positive loads right shoulder rear), head turn,
// right wrist target, left wrist target. Deliberate deceleration across body.
const THROW=[
 [0,0,-.015,.95,-3,29,-18,[-.35,-.025,.665],[.29,.24,.39]],
 [.12,-.014,.014,.95,1,20,-11,[-.32,.16,.72],[.24,.29,.30]],
 [.26,.012,.045,.94,12,-12,7,[-.19,.51,.55],[.17,.22,.19]],
 [.44,.032,.07,.92,18,-31,19,[.10,.43,.26],[.20,.11,.12]],
 [.62,.018,.048,.94,10,-22,14,[.21,.24,.12],[.26,.10,.06]],
 [.82,.008,.015,.96,5,-8,6,[-.12,.16,-.01],[.27,.12,-.05]],
 [1,0,0,.96,5,0,0,[-.32,.10,-.07],[.32,.10,-.07]]
];
const EXCHANGE=[
 [0,0,0,.91,8,15,-8,[-.136,.30,.29],[.136,.30,.30]],
 [.32,0,.015,.91,9,6,-4,[-.125,.36,.22],[.125,.36,.22]],
 [.72,.016,.04,.90,11,-10,7,[-.13,.48,.15],[.12,.48,.15]],
 [1,.025,.045,.90,13,-18,11,[-.13,.50,.12],[.12,.50,.12]]
];
const RETRACT=[
 [0,.025,.045,.90,13,-18,11,[-.13,.50,.12],[.12,.50,.12]],
 [.30,.02,.025,.92,10,-12,8,[-.12,.27,.11],[.15,.28,.13]],
 [.62,.005,.010,.95,6,-5,2,[-.21,.17,.04],[.25,.13,.03]],
 [1,0,0,.96,5,0,0,[-.32,.10,-.07],[.32,.10,-.07]]
];
const names=(name,n)=>Array.from({length:n},(_,i)=>name+'_'+(i+1));
export const LIVE_POSES=[...names('qb_throw',18),...names('qb_exchange',10),...names('qb_recover',12),...names('qb_scan',12),...names('qb_presnap',12),...names('wr_presnap',12),...names('db_presnap',12),...names('wr_watch',12),...names('db_watch',12)];
export const liveIndex=(t,n)=>1+Math.min(n-1,Math.floor(clamp(t)*n));
export function liveAction(name){
 const m=/^(qb_throw|qb_exchange|qb_recover|qb_scan|qb_presnap|wr_presnap|db_presnap|wr_watch|db_watch)_(\d+)$/.exec(name);if(!m)return null;
 const kind=m[1],i=+m[2]-1,n=kind==='qb_throw'?18:kind==='qb_exchange'?10:12,u=i/(n-1),a=(i%12)/12*2*Math.PI;
 if(['qb_throw','qb_exchange','qb_recover'].includes(kind)){
  const [x,y,h,tilt,twist,head,right,left]=sample(kind==='qb_throw'?THROW:kind==='qb_exchange'?EXCHANGE:RETRACT,u);
  return {kind,u,hip:[x,y,h],tilt,twist,head,hands:[right,left],ball:kind==='qb_exchange'||kind==='qb_throw'&&u<.22,
   palm:kind==='qb_throw'&&u>=.18&&u<.48?'throw':'relax',
   feet:[[-.215+.025*(kind==='qb_exchange'?0:smooth((u-.65)/.28)),-.24+.18*(kind==='qb_exchange'?0:smooth((u-.65)/.28)),.105],[.215,.23,.105]],heel:kind==='qb_throw'?Math.sin(Math.PI*Math.min(1,u/.66))*19:0,
   lift:kind==='qb_exchange'?0:Math.sin(Math.PI*clamp((u-.65)/.28))*.047};
 }
 const pre=kind.endsWith('presnap'),qb=kind.startsWith('qb'),wr=kind.startsWith('wr'),scan=kind==='qb_scan';
 // Slow asymmetric weight transfer and occasional gaze/check. Not bounces.
 const shift=Math.sin(a-.55),look=Math.sin(a*.997),check=Math.max(0,Math.sin(a))**3;
 const hip=pre?qb?[.012*shift,0,.91]:[.019*shift,-.013,wr?.84:.82]:[.023*shift,0,.96];
 const tilt=pre?qb?7:wr?27:20:5+2*check,twist=pre?qb?19+6*look:3*shift:5*look;
 const hands=pre?qb?[[-.175,.31+.025*check,.28],[.175+.035*check,.31+.050*check,.29+.035*check]]:wr?[[-.270,.285+.026*check,.025+.049*check],[.272,.28,.02]]:[[-.275,.315,.145+.033*check],[.275,.31,.135]]:[[-.32,.10+.08*check,-.07+.075*check],[.32,.10-.025*check,-.07+.025*check]];
 return {kind,u,hip,tilt,twist,head:qb?scan?12*look:10*look:pre?5*look:8*look,hands,ball:false,palm:'relax',
  feet:pre?qb?[[-.25,-.10,.105],[.25,.13,.105]]:wr?[[-.20,-.33,.105],[.20,.27,.105]]:[[-.23,-.13,.105],[.23,.10,.105]]:qb?[[-.19,-.06,.105],[.215,.23,.105]]:[[-.17,-.075,.105],[.17,.085,.105]]};
}
