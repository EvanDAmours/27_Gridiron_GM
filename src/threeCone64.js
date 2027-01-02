// Timed joystick agility course. Metres and seconds, independent of rendering.
export const CONES56=[{x:0,y:0},{x:0,y:4.57},{x:4.57,y:4.57}];
export const GATES56=[{x:.8,y:3.95,label:'Touch far line'},{x:.8,y:-.65,label:'Return to start'},{x:-.72,y:5.28,label:'Round left of middle cone'},{x:5.30,y:5.28,label:'Go outside end cone'},{x:5.30,y:3.85,label:'Round end cone'},{x:.72,y:3.85,label:'Inside middle cone'},{x:.8,y:-.65,label:'Sprint through finish'}];
export const newThreeCone56=()=>({phase:'ready',x:.8,y:-.65,vx:0,vy:0,time:0,penalty:0,gate:0,distance:0,stride:0,facing:180,view:180,coneCooldown:0,gateFlash:0,steerX:0,steerY:0,turn:0,stopAge:1,lean:0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function stepThreeCone56(s,dt,input={x:0,y:0}){
 if(s.phase==='done'||!Number.isFinite(dt)||dt<=0||dt>.3)return s;
 const ix=Number.isFinite(input.x)?input.x:0,iy=Number.isFinite(input.y)?input.y:0,n=Math.hypot(ix,iy),m=clamp(n,0,1),x=n>0?ix/n*m:0,y=n>0?iy/n*m:0;
 if(s.phase==='ready'){if(m<.16)return s;s.phase='run'}
 let remain=dt;
 while(remain>1e-8&&s.phase==='run'){
  const h=Math.min(remain,1/120);remain-=h;s.time+=h;s.gateFlash=Math.max(0,s.gateFlash-h);s.coneCooldown=Math.max(0,s.coneCooldown-h);
  const blend=1-Math.exp(-h*(m?27:48))
  s.steerX+=(x-s.steerX)*blend;s.steerY+=(y-s.steerY)*blend
  const speed=Math.hypot(s.vx,s.vy),dot=speed&&m?(s.vx*x+s.vy*y)/(speed*m):1
  const maxSpeed=7.35*(.68+.32*Math.max(0,dot))
  const before=s.vx
  const tx=s.steerX*maxSpeed,ty=s.steerY*maxSpeed,ax=tx-s.vx,ay=ty-s.vy,delta=Math.hypot(ax,ay),amount=Math.min(delta,(m>.1?(dot<0?30:19):29)*h);
  if(delta){s.vx+=ax/delta*amount;s.vy+=ay/delta*amount}
  const old={x:s.x,y:s.y};s.x+=s.vx*h;s.y+=s.vy*h;
  for(const cone of CONES56){const dx=s.x-cone.x,dy=s.y-cone.y,d=Math.hypot(dx,dy);if(d<.42){const nx=d?dx/d:0,ny=d?dy/d:-1;s.x=cone.x+nx*.42;s.y=cone.y+ny*.42;const impact=Math.min(0,s.vx*nx+s.vy*ny);s.vx-=nx*impact;s.vy-=ny*impact;if(!s.coneCooldown){s.penalty+=.5;s.coneCooldown=.8}}}
  const bx=clamp(s.x,-2.1,7),by=clamp(s.y,-1.9,6.5);if(bx!==s.x||by!==s.y){if(bx!==s.x)s.vx=0;if(by!==s.y)s.vy=0;s.x=bx;s.y=by}
  s.distance+=Math.hypot(s.x-old.x,s.y-old.y);s.stride+=Math.hypot(s.x-old.x,s.y-old.y)/(1.55+Math.min(1,speed/7)*1.6);
  const moving=Math.hypot(s.vx,s.vy)
  s.stopAge=moving>.32?0:s.stopAge+h
  s.lean+=(clamp((s.vx-before)/h/170,-.115,.115)-s.lean)*(1-Math.exp(-14*h))
  if(moving>.32||m>.2){
   const heading=Math.atan2(s.vx+2.6*x,-s.vy-2.6*y)*180/Math.PI
   const diff=((heading-s.facing+540)%360+360)%360-180
   const targetTurn=clamp(diff*21,-800,800)
   s.turn+=(targetTurn-s.turn)*(1-Math.exp(-39*h))
   s.facing+=clamp(s.turn*h,-Math.abs(diff),Math.abs(diff))
  }
  const gate=GATES56[s.gate];if(Math.hypot(s.x-gate.x,s.y-gate.y)<.63){s.gate++;s.gateFlash=.28;if(s.gate===GATES56.length){s.phase='done';s.vx=s.vy=0;s.result={cone:Math.round((s.time+s.penalty)*100)/100,elapsed:s.time,penalty:s.penalty};}}
 }
 return s;
}
export function bindJoystick56(el,{enabled=()=>true}={}){
 const input={x:0,y:0},keys=new Set(),thumb=el.querySelector('[data-thumb]');let id=null;
 const clear=()=>{id=null;keys.clear();input.x=input.y=0;if(thumb)thumb.style.transform='translate(0px,0px)'};
 const point=e=>{const r=el.getBoundingClientRect(),radius=r.width*.34,dx=(e.clientX-r.left-r.width/2)/radius,dy=(e.clientY-r.top-r.height/2)/radius,n=Math.hypot(dx,dy),m=n<.12?0:Math.min(1,((n-.12)/.88)**1.28);input.x=n?dx/n*m:0;input.y=n?-dy/n*m:0;if(thumb)thumb.style.transform='translate('+input.x*radius+'px,'+-input.y*radius+'px)'};
 const down=e=>{if(!enabled()||id!==null)return;e.preventDefault();id=e.pointerId;el.setPointerCapture(id);point(e)},move=e=>{if(e.pointerId===id)point(e)},up=e=>{if(e.pointerId===id)clear()};
 const mapping={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down'};
 const key=e=>{const k=mapping[e.key];if(!enabled()||!k||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName))return;e.preventDefault();if(e.type==='keydown')keys.add(k);else keys.delete(k);const x=+keys.has('right')-+keys.has('left'),y=+keys.has('up')-+keys.has('down'),n=Math.hypot(x,y);input.x=n?x/n:0;input.y=n?y/n:0};
 el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',clear);window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear);
 return {input,clear,dispose(){clear();el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('lostpointercapture',clear);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear)}};
}
