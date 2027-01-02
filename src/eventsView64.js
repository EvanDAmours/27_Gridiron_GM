import {venue} from './venue64.js'
import {drawCombineScene,drawCombineAthlete,drawFootball,drawCone,getCombineCatchGrip,CATCH_CONTACT,createCombineScout} from './combineAnimation64.js';
import {passAt} from './gauntlet.js';
import {pixText} from './arcade/pixfont.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const txt=(c,s,x,y,z=1,col='#eef3f7',align='left')=>pixText(c,s,x,y,z,col,align);
const color=r=>r?.grade==='perfect'?'#ffcc50':r?.grade==='good'?'#6ee6a2':r?.grade==='edge'?'#ffc88a':'#ff8b75';
function ring(c,x,y,col){for(let i=0;i<12;i++){const a=i*Math.PI/6;box(c,x+Math.cos(a)*8-1,y+Math.sin(a)*8-1,2,2,col);}}
export function drawGauntlet(c,rig,s,W=320,H=168,pos="WR"){
 venue(c,'gauntlet');
 const p=s.plan[s.index],prev=s.plan[Math.max(0,s.index-1)],ground=147,scale=.306;
 for(const q of s.plan){const x=q.cx;box(c,x,143,1,8,'#a5c3a0');box(c,x-2,150,5,1,'#a5c3a0');}
 for(const x of [94,224])drawCone(c,x,151);
 // Jog to the next station. The receiver is planted during flight, so the ball
 // arrives exactly at the actual hands rather than an approximate crosshair.
 const moving=s.phase==='wait'&&s.index>0&&s.waitAge<.32;
 const cx=moving?mix(prev.cx,p.cx,ease(s.waitAge/.32)):p.cx,x=cx-24,y=ground-88;
 const q=clamp(s.passAge/p.duration);
 const amount=s.phase==='flight'?mix(0,CATCH_CONTACT,ease(q/.99)):s.phase==='recover'?mix(CATCH_CONTACT,1,ease(s.recoverAge/.27)):0;
 const pose=s.phase==='done'?'stand':moving?'run':'catch',dir=moving?1:p.dir;
 const hands=drawCombineAthlete(c,rig,x,y,pose,moving?(cx-prev.cx)/63:0,{dir,amount:moving?1:amount,scale});
 const target=getCombineCatchGrip(rig,p.cx-24,y,{dir:p.dir,amount:CATCH_CONTACT,scale})??{x:p.cx+p.dir*20,y:95};
 if(s.phase==='flight'||s.phase==='recover'){
  const caught=s.phase==='recover'&&s.last?.pts>0;
  if(s.phase==='flight'&&q<.97)ring(c,target.x,target.y,'#d9dca1');
  if(caught&&hands){
   const mid={x:(hands.leftHand.x+hands.rightHand.x)/2,y:(hands.leftHand.y+hands.rightHand.y)/2};
   const start=passAt(p,target,p.duration+Math.max(0,(s.last?.errorMs??0)/1000));
   const blend=ease(s.recoverAge/.075);
   drawFootball(c,mix(start.x,mid.x,blend),mix(start.y,mid.y,blend),-.18,.83);
  }else{
   const b=passAt(p,target,s.passAge);
   if(b.y<ground+4&&b.x>-8&&b.x<W+8){
    c.save();c.globalAlpha=.2;box(c,clamp(b.x,0,W)-3,ground-1,7,2,'#142438');c.restore();
    drawFootball(c,b.x,b.y,b.angle,.83);
   }
  }
 }
}
import {CONES56,GATES56} from './threeCone64.js';
import {coneViews56} from './combineMotion64.js';

const xy=p=>[87+p.x*31,135-p.y*15],angle=(a,b)=>Math.abs(((a-b+540)%360+360)%360-180);
export function drawThreeCone56(c,me,s){
 venue(c,'cone');c.save();c.imageSmoothingEnabled=false;
 c.strokeStyle='#d8e4bd70';c.lineWidth=1;c.setLineDash([2,4]);c.beginPath();c.moveTo(...xy({x:.8,y:-.65}));for(const p of GATES56)c.lineTo(...xy(p));c.stroke();c.setLineDash([]);
 for(let i=0;i<CONES56.length;i++){const [x,y]=xy(CONES56[i]);drawCone(c,x,y);c.fillStyle='#eaf1dd';c.font='7px monospace';c.fillText(String(i+1),x+7,y+1)}
 if(s.gate<GATES56.length){const [x,y]=xy(GATES56[s.gate]);c.strokeStyle='#ffda6b';c.lineWidth=2;c.beginPath();c.ellipse(x,y,18,10,0,0,Math.PI*2);c.stroke()}
 const [x,y]=xy(s),moving=s.phase!=='done'&&s.stopAge<.13,best=coneViews56.reduce((a,b)=>angle(a,s.facing)<angle(b,s.facing)?a:b);
 // A little hysteresis prevents flicker on the boundary between two views.
 if(!Number.isFinite(s.view)||angle(s.view,s.facing)>18)s.view=best;const view=s.view;
 if(s.gate<GATES56.length){
 const [gx,gy]=xy(GATES56[s.gate]),d=Math.hypot(gx-x,gy-y)
 if(d>20){c.strokeStyle='#ffd251';c.setLineDash([3,3]);c.beginPath();c.moveTo(x,y);c.lineTo(gx,gy);c.stroke();c.setLineDash([])}
 }
 c.translate(x,y);c.rotate(s.lean||0);c.translate(-x,-y)
 drawCombineAthlete(c,me,x-24,y-88,moving?'run':'stand',s.stride,{facing:view,amount:1,scale:.185,shadowY:y});
 c.restore()}

export function dash59(c,me,s){
 const coast=s.phase==='done'?clamp(s.finishAge/.85):0
 const yd=s.yd+4.5*coast*(2-coast),cam=Math.max(0,Math.min(30,yd-5)),X=y=>55+16*(y-cam)
 venue(c,"forty",cam*16)
 // Track markings, timing lights and the athlete share field coordinates.
 c.save()
 c.beginPath();c.rect(0,86,320,82);c.clip()
 for(let j=-5;j<=48;j++){
  const x=X(j)
  if(x< -18||x>338)continue
  if(j%5===0){
   box(c,x,87,1,63,j===40?'#c5ff48':'#c4e8dbaa')
   if(j>=0&&j<=40)txt(c,String(j),x,155,1,'#edfff0','center')
   if(j>=0&&j<=40&&j%10===0){
    box(c,x-1,88,2,13,'#101a26');box(c,x-4,87,8,5,'#182838');box(c,x-2,88,4,2,s.yd>=j?'#c5ff48':'#ff9348')
    drawCone(c,x,107)
   }
  }
  box(c,x,144,1,4,'#d9ebcd')
 }
 c.restore()
 const next=s.plan[s.checkpoint]
 if(next&&s.phase!=='ready'){
 const x=X(next.yd);for(let y=91;y<148;y+=6)box(c,x,y,1,3,'#ffcd4d')
 }
 const running=['run','timing'].includes(s.phase)||coast>0&&coast<1
 const phase=.94+Math.min(yd,8)/3.8+Math.max(0,yd-8)/4.95
 drawCombineAthlete(c,me,X(yd)-24,53,s.phase==='set'?'crouch':running?'run':'stand',phase,{scale:.25,amount:clamp(s.elapsed*4)})
}
