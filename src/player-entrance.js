import {stadiumCast} from "./entrance-life.js";
import {field} from './entrance-turf.js';
// A short presentation camera. Simulation coordinates and clocks stay frozen.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const ENTRANCE_DURATION=4.2;
import {stands} from './entrance-stands.js';
// Sample the curve by arc length. Within a shot every step has equal ground
// travel until the final braking step, regardless of the runner's assignment.
function gait(shot,age,width,approach,dz,tx,tz,s,d,start){
 const path=u=>shot?[tx+s*approach*(1-u)**2,tz-d*dz*(1-u*u)]:[s*(30-Math.min(width-approach,11)*u),start];
 let lengths=[0],previous=path(0);
 for(let i=1;i<=32;i++){
  const p=path(i/32);lengths.push(lengths[i-1]+Math.hypot(p[0]-previous[0],p[1]-previous[1]));previous=p;
 }
 const length=lengths[32],v=shot?clamp((age-1.65)/1.85):clamp((age-.12)/1.53);
 const distance=length*(shot?(v<.72?v/.86:1-(1-v)**2/.4816):v);
 function at(m){
  let i=1;while(i<32&&lengths[i]<m)i++;
  return (i-1+(m-lengths[i-1])/(lengths[i]-lengths[i-1]))/32;
 }
 const u=at(distance),runner=path(u),jog=length<(shot?7.4:7);
 const pose=age>=3.5?'ready':jog?'jog':'run';
 const steps=Math.max(2,Math.round(length/(jog?1.08:1.47))),stride=length/steps;
 const progress=distance/stride,step=Math.floor(progress),part=progress-step;
 const phase=pose==='ready'?0:(progress%2)/2;
 const lead=jog?.36:.49,plantU=at(Math.min(length,step*stride+lead));
 const point=path(plantU),dx=shot?-s*approach*(1-plantU):-s,dz0=shot?d*dz*plantU:0;
 const norm=Math.hypot(dx,dz0)||1,side=step%2?-1:1;
 const plant=[point[0]+side*.115*dz0/norm,point[1]-side*.115*dx/norm];
 return {runner,u,pose,phase,plant,part,side,step};
}
// Sole offsets in the native 44-pixel-per-unit sprite bank. The planted
// shoe is registered to a fixed field coordinate while the camera travels.
function cleat(ctx,cam,x,y,h){
 const {part,side,plant,pose,heading,step}=cam;
 if(pose==='ready')return [x,y];
 const jog=pose==='jog',n=jog?2:3,k=Math.floor(part*n);
 const yaw=(jog?[0,75,180,-75]:[0,45,75,135,180,-135,-75,-45]).reduce((a,b)=>Math.cos((b-heading)*Math.PI/180)>Math.cos((a-heading)*Math.PI/180)?b:a)*Math.PI/180;
 const forward=(jog?[.37,-.085]:[.49,.045,-.39])[k];
 const soleX=forward*Math.sin(yaw)-side*.118*Math.cos(yaw),soleY=.225*(forward*Math.cos(yaw)+side*.118*Math.sin(yaw));
 const [px,py]=cam.project(...plant),scale=h/1.76;
 const support=1-smooth((part-.57)/.22);
 const fx=x+support*clamp(px-x-soleX*scale,-scale*.17,scale*.17);
 const fy=y+support*clamp(py-y-soleY*scale,-scale*.105,scale*.105)-scale*.045*Math.sin(Math.PI*clamp((part-.70)/.30));
 if(support>0){
  ctx.save();ctx.globalAlpha*=support;ctx.fillStyle='#041d18ac';
  ctx.beginPath();ctx.ellipse(px,py,scale*(.085+.08*Math.abs(Math.sin(yaw))),scale*.028,0,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 if(part>.54){
  const a=(part-.54)/.46;
  ctx.save();ctx.globalAlpha*=1-a*a;
  for(let i=0;i<5;i++){
   const f=Math.sin(i*17+step*7);
   ctx.fillStyle=['#90b358','#244b2e','#568336'][i%3];
   ctx.fillRect(px+scale*a*(f*.15-Math.sin(yaw)*.22),py-scale*(.055+.03*f)*4*a*(1-a),scale*.022,scale*.013);
  }
  ctx.restore();
 }
 // The close camera tracks the pelvis. Keep the foot lock on the ground
 // effects here, without shifting the entire actor on each animation frame.
 return cam.shot?[fx,fy]:[x,y];
}

// The edit between shots skips the middle of long cross-field substitutions.
// The final approach bends in from behind the player's own unit.
export function entranceCamera(W,H,age,cut={}){
 const shot=age>=1.65,s=cut.homeSide||-1,d=cut.side==='def'?-1:1,los=cut.los??44;
 const [tx,tz]=cut.target||[s*12,los-d],width=30-s*tx;
 const lane=d===1?Math.max(5,Math.min(10,10-Math.abs(tx)*.24)):Math.max(5,17-(tz-los));
 const dz=Math.min(lane,d*(tz-los)+ (d===1?10:17));
 const approach=Math.min(8,width*.45),start=tz-d*dz;
 const motion=gait(shot,age,width,approach,dz,tx,tz,s,d,start),{runner,u}=motion,bend=1-u;
 const look=Math.abs(tx)>4?Math.sign(tx):s;
 const theta=shot?-look*.57:-s*1.32;
 const forward=[Math.sin(theta),d*Math.cos(theta)],right=[d*Math.cos(theta),-Math.sin(theta)];
 const focal=Math.min(W*.84,H*(shot?1.44:1.76)),horizon=H*(shot?.265:.32);
 const eyeHeight=shot?3.65:1.45,dist=shot?13:6.25+age*.85;
 const focus=shot?[tx+look*-1.65+s*approach*bend*bend*.68,tz-d*dz*(1-u*u)*.85]:runner;
 const eye=focus.map((a,i)=>a-forward[i]*dist);
 const local=(x,z,h=0)=>{const dx=x-eye[0],dz=z-eye[1];return[dx*right[0]+dz*right[1],dx*forward[0]+dz*forward[1],h]};
 const screen=([x,z,h])=>[W*.5+x*focal/z,horizon+(eyeHeight-h)*focal/z];
 const yaw=(x,z)=>Math.atan2(x*right[0]+z*right[1],-x*forward[0]-z*forward[1])*180/Math.PI;
 const heading=shot?yaw(-s*approach*bend,d*dz*u):yaw(-s,0);
 return {...motion,shot,focal,horizon,eyeHeight,local,screen,project:(x,z,h=0)=>screen(local(x,z,h)),heading,yaw,
  eye,forward,right,entryZ:start};
}
function polygon(ctx,cam,points,color){
 let poly=points.map(p=>cam.local(...p));const out=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[1]>=.8,ib=b[1]>=.8;if(ia)out.push(a);if(ia!==ib){const t=(.8-a[1])/(b[1]-a[1]);out.push(a.map((v,k)=>v+(b[k]-v)*t))}}
 if(out.length<3)return;ctx.beginPath();out.forEach((p,i)=>{const [x,y]=cam.screen(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function line(ctx,cam,a,b,color,width=.08){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,x=-dz/len*width/2,z=dx/len*width/2;polygon(ctx,cam,[[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],color)
}
export function drawPlayerEntrance(ctx,viewport,cut,drawActor){
 const W=viewport.W,H=viewport.H,t=cut.age,cam=entranceCamera(W,H,t,cut),fade=1-smooth((t-3.55)/.65);
 if(fade<=0)return;ctx.save();ctx.globalAlpha=fade;
 field(ctx,cam,W,H,cut,polygon,line);
 stands(ctx,W,H,cam,cut);
 const cast=[...(cut.cast||[]),{...cut,position:cam.runner,hero:true}].map(actor=>({actor,depth:cam.local(...actor.position)[1]})).filter(v=>v.depth>2);
 stadiumCast(ctx,cam,cut,W,cast);cast.sort((a,b)=>b.depth-a.depth);
 for(const {actor,depth,draw}of cast){
  if(draw){draw();continue}
  const [px,py]=cam.project(...actor.position),h=cam.focal/depth*1.76;
  if(px<-h||px>W+h||py-h>H)continue;
  ctx.fillStyle='#0b251c66';ctx.beginPath();ctx.ellipse(px,py,h*.22,h*.045,0,0,Math.PI*2);ctx.fill();
  const [footX,footY]=actor.hero?cleat(ctx,cam,px,py,h):[px,py];
  drawActor(ctx,{...actor,rearRun:actor.hero&&!cam.shot,footX,footY,height:h,phase:actor.hero?cam.phase:0,pose:actor.hero?cam.pose:'ready',yaw:actor.hero?cam.heading:cam.yaw(0,actor.side==='off'?1:-1)});
 }
 // Letterboxing and a broadcast-style lower third identify the entering player.
 const bar=Math.max(18,H*.075);ctx.fillStyle='#080e17';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar);
 ctx.save();ctx.globalAlpha*=1-smooth((t-1.28)/.36);const pad=Math.max(16,W*.035),panelY=H-bar-Math.max(80,H*.19),panelW=Math.min(W-pad*2,Math.max(240,W*.34));
 ctx.fillStyle='#0b1729eb';ctx.fillRect(pad,panelY,panelW,Math.max(72,H*.17));ctx.fillStyle=cut.color||'#f6bd45';ctx.fillRect(pad,panelY,5,Math.max(72,H*.17));
 ctx.textAlign='left';ctx.fillStyle='#9eb2cb';ctx.font='bold '+Math.max(11,Math.min(15,H*.029))+'px system-ui';ctx.fillText(cut.backup?'OFF THE BENCH · FIRST APPEARANCE':'FIRST APPEARANCE',pad+18,panelY+23,panelW-30);
 let font=Math.max(19,Math.min(32,H*.059));ctx.font='bold '+font+'px system-ui';while(ctx.measureText(cut.name).width>panelW-34&&font>14){font--;ctx.font='bold '+font+'px system-ui'}ctx.fillStyle='#f7f9fd';ctx.fillText(cut.name,pad+18,panelY+49);
 ctx.fillStyle='#bbc9dd';ctx.font=Math.max(12,Math.min(16,H*.028))+'px system-ui';ctx.fillText('#'+cut.number+' · '+cut.role,pad+18,panelY+69);
 ctx.restore();ctx.save();if(cam.shot)ctx.translate(0,H-2*bar-37);ctx.fillStyle="#0b1729cf";ctx.fillRect(W-pad-159,bar+6,167,25);ctx.fillStyle='#d9e4f1';ctx.textAlign='right';ctx.font='bold '+Math.max(11,Math.min(14,H*.027))+'px system-ui';ctx.fillText('TAP OR SPACE TO SKIP',W-pad,bar+24,150);ctx.restore();
 ctx.fillStyle='#d1aa53';ctx.fillRect(0,H-3,W*clamp(t/ENTRANCE_DURATION),3);
 if(t<.56){ctx.globalAlpha=1-smooth((t-.12)/.44);ctx.fillStyle='#080e17';ctx.fillRect(0,0,W,H)}
 ctx.restore();
}
