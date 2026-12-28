import {drawCombineScene,drawCombineAthlete,drawFootball,drawCone,getCombineCatchGrip,CATCH_CONTACT,createCombineScout} from './combineAnimation.js';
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
 drawCombineScene(c,'gauntlet',W,H);
 const p=s.plan[s.index],prev=s.plan[Math.max(0,s.index-1)],ground=147,scale=.30;
 for(const q of s.plan){const x=q.cx;box(c,x,143,1,8,'#a5c3a0');box(c,x-2,150,5,1,'#a5c3a0');}
 for(const x of [94,224])drawCone(c,x,151);
 for(const [x,coat,skin] of [[35,'#d3b464','#c79164'],[285,'#254d76','#c08b61']]){
  const scout=createCombineScout(coat,skin);c.drawImage(scout,x-8,54,16,32);
 }
 // Jog to the next station. The receiver is planted during flight, so the ball
 // arrives exactly at the actual hands rather than an approximate crosshair.
 const moving=s.phase==='wait'&&s.index>0&&s.waitAge<.32;
 const cx=moving?mix(prev.cx,p.cx,ease(s.waitAge/.32)):p.cx,x=cx-24,y=ground-88;
 const q=clamp(s.passAge/p.duration);
 const amount=s.phase==='flight'?mix(0,CATCH_CONTACT,ease(q/.99)):s.phase==='recover'?mix(CATCH_CONTACT,1,ease(s.recoverAge/.27)):0;
 const pose=s.phase==='done'?'stand':moving?'run':'catch',dir=moving?1:p.dir;
 const hands=drawCombineAthlete(c,rig,x,y,pose,moving?s.waitAge*8:0,{dir,amount:moving?1:amount,scale});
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
 box(c,0,0,W,27,'#142438');
 txt(c,pos==='TE'?'SEAM CATCHES':'GAUNTLET',8,6,2,'#edf1f5');
 txt(c,Math.round(s.score/s.plan.length*100).toString(),W-8,5,3,'#ffb300','right');
 box(c,25,30,W-50,24,'#142438');
 const msg=s.phase==='ready'?'WATCH THE BALL':s.phase==='done'?'DRILL COMPLETE':s.phase==='recover'?s.last.label:s.phase==='wait'?'PASS '+(s.index+1)+' / 6':s.attempt?'INPUT LOCKED':'CATCH AT THE HANDS';
 txt(c,msg,33,33,1,s.phase==='recover'?color(s.last):'#e0eaf1');
 if(s.phase==='flight')txt(c,p.dir===1?'FROM RIGHT':'FROM LEFT',W-33,33,1,'#a9c3d6','right');
 const w=38,gap=5;
 for(let i=0;i<s.plan.length;i++){const r=s.results[i],px=33+i*(w+gap);box(c,px,43,w,7,r?color(r):'#314857');if(i===s.index&&!r&&s.phase!=='ready')box(c,px,43,w,2,'#ffbd24');}
 if(s.phase==='ready')txt(c,'6 PASSES  /  MIXED SPEEDS',W/2,64,1,'#e7eef6','center');
 if(s.phase==='done')txt(c,s.results.filter(r=>r.pts>0).length+' OF 6 CAUGHT',W-33,33,1,'#ffdd81','right');
}
