import {rig,blendRig,twoBone,add,sub,mul,lerp} from '../v26/rig.js';
import {supportHeight} from '../v26/footRig.js';
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
// World-space foot tracks. Root translation comes from the same step schedule.
// A support cleat keeps its turf position and heading until its next swing.
export function quarterback52(name,u,build='balanced'){
 u=clamp(u);
 const frames=(prefix,t,n)=>{const v=clamp(t)*(n-1),j=Math.floor(v),a=rig(prefix+'_'+(j+1),build,{role:'QB'}),b=rig(prefix+'_'+(Math.min(n-1,j+1)+1),build,{role:'QB'});return blendRig(a,b,v-j,'qb_trial',{ball:'auto'})};
 const ramp=(a,b)=>ease((u-a)/(b-a));
 let p=frames('pocket',u,8);
 const throwing=['hitch','pressure','cross','deep'].includes(name);
 if(name==='pump'){
  const load=ramp(.22,.47)*(1-ramp(.51,.81));p=frames('passload',load,5);
 }else if(throwing){
  const load=frames('passload',ramp(.46,.70),5),follow=frames('passfollow',ramp(.70,.94),6);
  p=u<.70?blendRig(p,load,ramp(.40,.50),'qb_trial',{ball:'auto'}):blendRig(load,follow,ramp(.70,.78),'qb_trial',{ball:'auto'});
 }
 // Lower the pelvis into a usable passing base without tilting the planted legs.
 const dz=.806+.008*Math.sin(Math.PI*u)-p.hip[2],move=v=>add(v,[0,0,dz]);
 const loc=p.loc,spine=p.spineSection;
 p={...p,hip:move(p.hip),head:move(p.head),neck:move(p.neck),neckPath:p.neckPath?.map(move),loc:(...args)=>move(loc(...args)),spineSection:h=>{const q=spine(h);return {...q,C:move(q.C)}},arms:p.arms.map(a=>({...a,shoulder:move(a.shoulder),elbow:move(a.elbow),hand:move(a.hand)})),legs:p.legs.map(l=>({...l,hip:move(l.hip),knee:move(l.knee),ankle:move(l.ankle)})),ball:p.ball?{...p.ball,center:move(p.ball.center)}:null};
 const movement={climb:[0,.64,4,.08,.73],shuffle:[.58,0,4,.08,.73],hitch:[0,.24,2,.08,.40],pressure:[0,-.26,2,.08,.40],cross:[.30,.10,2,.08,.40],deep:[0,.38,2,.08,.40],protect:[0,-.10,2,.12,.56]}[name];
 const base=[[-.24,-.12],[.25,.17]],feet=base.map(([x,y],i)=>({x,y,heading:i?9:-8,lift:0,phase:0,contact:true}));
 let x=0,y=0,weight=0,swing=-1;
 if(movement){
  const [dx,dy,steps,start,end]=movement,segment=(end-start)/steps,leading=name==='pressure'?0:1;
  // Each foot advances half the total path per swing. Both follow the body.
  for(let k=0;k<steps;k++){
   const h=(u-start-k*segment)/segment,t=clamp((h-.10)/.80),a=ease(t),i=(leading+k)%2;
   feet[i].x+=dx*2/steps*a;feet[i].y+=dy*2/steps*a;
   x+=dx/steps*ease(h);y+=dy/steps*ease(h);
   if(t>0&&t<1){feet[i].lift=(name==='shuffle'?.075:.095)*Math.sin(Math.PI*t);feet[i].contact=false;feet[i].phase=t;swing=i;weight=(i?1:-1)*Math.sin(Math.PI*t)}
  }
  x-=dx*.5;y-=dy*.5;for(const f of feet){f.x-=dx*.5;f.y-=dy*.5}
 }
 const yaw=name==='cross'?-25*ramp(.46,.75):0;
 const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 p.legs=p.legs.map((l,i)=>{
  const f=feet[i],tilt=f.contact?0:12*Math.sin(Math.PI*2*f.phase),foot={footTilt:tilt,footYaw:f.heading-yaw,footBank:0,footFlex:f.contact?0:8*Math.sin(Math.PI*f.phase),contact:f.contact};
  const dx=f.x-x,dy=f.y-y,target=[dx*c-dy*s,dy*c+dx*s,supportHeight(foot)+f.lift];
  const [knee,ankle]=twoBone(l.hip,target,.435,.420,[i?.08:-.08,.8,.10]);
  return {...l,...foot,knee,ankle,load:f.contact?1:0,drive:f.contact?.4:0};
 });
 p.headTurn=(p.headTurn||0)+(name==='scan'?48*Math.sin(2*Math.PI*u):name==='protect'?-22*ramp(.12,.44):0);
 return {p,x,y,yaw,pitch:0,roll:0,z:0,role:'QB',build,feet,weight,swing};
}
