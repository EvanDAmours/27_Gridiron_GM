import {headingOf,wrapAngle} from './v26/locomotion.js';
import {supportDistance,DUTY} from './v26/footRig.js';
const C=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=x=>{x=C(x,0,1);return x*x*(3-2*x)};
// Displacement drives stride phase at every paint. Acceleration is filtered,
// cuts latch their outside support, and stopped feet never cycle in place.
export function footwork45(S,e,m,dt,man,build='balanced'){
 if(S.kind||!['live','carry'].includes(S.phase)||e.down>0||e.mode==='block'||e.mode==='protect'){m.feet45=null;return null}
 const has=S.ball.holder===e.key;
 if(e.key==='QB'&&has&&S.phase!=='carry')return null;
 const f=m.feet45??={x:e.x,y:e.y,phase:m.phase||0,heading:m.heading,speed:Math.hypot(e.vx||0,e.vy||0),acc:0,clock:0,lock:null,offset:[0,0],cool:0};
 const dx=e.x-f.x,dy=e.y-f.y,dist=Math.hypot(dx,dy);f.x=e.x;f.y=e.y;f.clock+=dt;
 if(dist>2||dt<=0){f.lock=null;return null}
 const speed=dist/Math.max(dt,1/240),prior=f.speed;f.speed=speed;f.acc+=(C((speed-prior)/Math.max(dt,.001),-25,25)-f.acc)*(1-Math.exp(-dt*10));
 const desired=dist>.0001?headingOf(dx,dy):f.heading,diff=wrapAngle(desired-f.heading);
 f.cool=Math.max(0,f.cool-dt);
 if(!f.clip&&!f.cool&&prior>2&&speed>1.2&&(e.plant>0||Math.abs(diff)>30)){
  const dir=e.plant>0?(e.outside<0?'right':'left'):diff>0?'left':'right';
  f.clip={name:'routecut'+(has?'_ball':'')+'_'+dir,at:f.clock,duration:C(.24+Math.abs(diff)*.0008,.26,.40),from:f.heading,to:desired};f.lock=null;
 }else if(!f.clip&&prior>1.6&&f.acc<-3.8&&speed<5.5){f.clip={name:'brakestep'+(has?'_ball':''),at:f.clock,duration:.32};f.lock=null}
 let result;
 if(f.clip){const q=f.clip,u=C((f.clock-q.at)/q.duration,0,1);if(q.from!=null){q.to=desired;f.heading=wrapAngle(q.from+wrapAngle(q.to-q.from)*ease((u-.1)/.85))}result={clip:q.name,stage:Math.min(7,Math.floor(u*8)),count:8};if(u>=1){f.clip=null;f.cool=.16;f.lock=null}}
 else{
  f.heading=wrapAngle(f.heading+diff*(1-Math.exp(-dist*7)));
  const accel=f.acc>1.6&&speed<7.7,intensity=accel?.88:speed<4?.72:1;
  const stride=supportDistance(intensity,accel?1:0,build)/DUTY*1.12*Math.sin(75*Math.PI/180)*3.3/1.76*man;
  f.phase=(f.phase+dist/Math.max(.3,stride))%1;
  const family=accel?'runaccel':speed<4?'runjog':'runhuman';
  // Use twelve evenly-spaced samples from the original twenty-four pose stride.
  result={clip:family+(has?'_ball':''),stage:Math.floor(f.phase*12),count:12};
 }
 f.offset=f.offset.map(x=>x*Math.exp(-dt*13));
 return {...result,heading:f.heading,speed,state:f,has};
}
export function plantOffset45(f,cell,e,heading,scale){
 const p=cell?.support;
 if(!p){f.lock=null;return f.offset}
 const h=heading*Math.PI/180,px=(Math.cos(h)*p.x+Math.sin(h)*p.y)*scale,py=(-Math.sin(h)*p.x+Math.cos(h)*p.y)*scale;
 if(!f.lock||f.lock.side!==p.side){f.lock={side:p.side,x:e.x+px+f.offset[0],y:e.y+py+f.offset[1]}}
 const dx=f.lock.x-e.x-px,dy=f.lock.y-e.y-py,mag=Math.hypot(dx,dy),k=mag>.22?.22/mag:1;
 f.offset=[dx*k,dy*k];return f.offset;
}
