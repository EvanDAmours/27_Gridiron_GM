import {drawCombineAthlete,drawCone} from './combineAnimation64.js'
import {jointFrame55} from './combineMotion64.js'
import {pixText} from './arcade/pixfont.js'
const clamp=x=>Math.max(0,Math.min(1,x)),lime='#c5ff48',gold='#ffd157'
const label=(c,t,x,y,col='#fff')=>pixText(c,t,x,y,1,col,'center')
const rect=(c,x,y,w,h,m)=>{c.fillStyle=m;c.fillRect(x,y,w,h)}
const line=(c,x,y,X,Y,m,w=1)=>{c.strokeStyle=m;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
const plates=[]
function build(end){
 const b=Object.assign(document.createElement('canvas'),{width:960,height:504}),c=b.getContext('2d')
 c.scale(3,3)
 rect(c,0,0,320,168,'#12253b')
 for(let i=0;i<16;i++){
  let x=i*21
  rect(c,x,0,19,21,'#293f57')
  line(c,x,0,x+10,10,'#7890a6',.8);line(c,x+10,10,x+20,0,'#7890a6',.8)
  rect(c,x,9,21,1,'#0c182c')
  for(let k=0;k<4;k++)rect(c,x+k*5,12,4.25,8,'#6391ae')
  if(i%2===0){
   const g=c.createRadialGradient(x+9,6,1,x+9,6,20);g.addColorStop(0,'#e0fbffae');g.addColorStop(1,'#80c8ff00');rect(c,x-12,0,44,22,g)
   rect(c,x,4,18,1.6,'#f3feff')
  }
 }
 for(let x=0;x<320;x+=16){rect(c,x,22,15,14,'#152d46');rect(c,x,22,15,.8,'#466780')}
 for(let x of [50,270]){label(c,'GRIDIRON GM',x,25,lime)}
 rect(c,93,0,134,35,'#071421');rect(c,95,1,130,32,'#253951');rect(c,96,2,128,30,'#0d1d2e')
 const g=c.createLinearGradient(0,36,0,168);g.addColorStop(0,'#205348');g.addColorStop(.4,'#28745c');g.addColorStop(1,'#36825a')
 rect(c,0,36,320,132,g)
 let seed=83
 function rand(){return (seed=seed*16807%2147483647)/2147483647}
 for(let j=0;j<6200;j++)rect(c,320*rand(),36+132*rand(),.8,.6,rand()<.5?'#061e261c':'#a4f09219')
 rect(c,0,41,320,1.3,'#eff6dc')
 if(end){
 for(let y of [49,61,79,106,145]){
   rect(c,0,y,320,1,'#e0f1dd86')
   for(let i=1;i<5;i++)for(const d of [-1,1])rect(c,160+d*(18+y*.22),y+(2+y*.04)*i,4,.85,'#e0f1ddba')
 }
 for(let d of [-1,1])line(c,160+d*100,41,160+d*186,168,'#eff9e8',2)
 }else for(const y of [95,154])rect(c,0,y,320,1.3,'#f7fff1a6')
 return b
}
function field(c,end,title,msg,scroll=0){
 const key=+end;plates[key]??=build(end)
 c.drawImage(plates[key],0,0,320,168)
 if(!end){
 for(let j=0;j<12;j++){
 const x=j*36-scroll%36
 rect(c,x,42,18,126,'#b7ffce09')
 for(let i=0;i<4;i++){rect(c,x+i*9,99,1,3,'#ddf4df99');rect(c,x+i*9,148,1,3,'#ddf4df99')}
 if((j+Math.floor(scroll/36))%2===0)rect(c,x,43,.9,125,'#ddf4df55')
 }
 }
 label(c,title,160,7,lime);label(c,msg,160,20,gold)
}
function football(c,x,y,angle=0,z=1,spin=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z)
 let g=c.createLinearGradient(0,-3.6,0,3.6);g.addColorStop(0,'#e89354');g.addColorStop(.55,'#994d2a');g.addColorStop(1,'#442218')
 c.beginPath();c.moveTo(-6,0);c.bezierCurveTo(-4,-4.4,4,-4.4,6,0);c.bezierCurveTo(4,4.4,-4,4.4,-6,0);c.fillStyle=g;c.fill();c.strokeStyle='#321c17';c.lineWidth=.7;c.stroke()
 const seam=1.8*Math.sin(spin)
 line(c,-5,0,0,seam,'#51281a',.5);line(c,0,seam,5,0,'#51281a',.5)
 if(Math.cos(spin)>0)for(let i=-2;i<=2;i++)rect(c,i,seam-.85,.55,1.55,'#fffae8')
 c.restore()
}
const pose=(c,me,k,u,x,y,z)=>drawCombineAthlete(c,me,x-24,y-88,k,u,{dir:1,amount:u,scale:z})

function contact(me,k,u,x,y,z,throwing=false){
 const m=jointFrame55(me,k,u,1).meta,f=z*256/(1.78*m.scale)
 if(!throwing&&m.ball)return {x:x+(m.ball.x-m.anchor[0])*f,y:y+(m.ball.y-m.anchor[1])*f}
 const a=m.hands.map(h=>({x:x+(h.x-m.anchor[0])*f,y:y+(h.y-m.anchor[1])*f}))
 return throwing&&m.release?{x:x+(m.release.x-m.anchor[0])*f,y:y+(m.release.y-m.anchor[1])*f}:throwing?a[0]:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}
}
function fly(c,a,b,q,arc,z){
 const x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q-4*q*(1-q)*arc
 football(c,x,y,Math.atan2(b.y-a.y-4*(1-2*q)*arc,b.x-a.x),z,q*Math.PI*6)
}
// Ballistic drop and two diminishing rebounds, all in field coordinates.
function loose(c,origin,t,vx,vy,floor,z){
 const g=510,fall=(Math.sqrt(vy*vy+2*g*Math.max(0,floor-origin.y))-vy)/g
 let y=origin.y+vy*t+g*t*t/2,dt=t-fall,v=(vy+fall*g)*.39
 if(dt>=0){
  y=floor
  for(let n=0;n<2;n++){
   if(dt<2*v/g){y+=dt*(g*dt/2-v);break}
   dt-=2*v/g;v*=.4
  }
 }
 const x=origin.x+vx*t
 c.save();c.fillStyle='#10221854';c.beginPath();c.ellipse(x,floor+3,4,1,0,0,Math.PI*2);c.fill();c.restore()
 football(c,x,y,-.3+t*11,z,t*14)
}
function passer(c,me,k,x,y,z,t){
 // Samples 0–10 contain the leather and fingers in the same depth pass.
 // Sample 11 opens the hand and hands ownership to the trajectory.
 pose(c,me,k,t<0?Math.min(10.99/23,clamp((t+.28)/.28)*11/23):clamp((11.01+t*39)/23),x,y,z)
}
const flights=[.86,.68,.97,.62,.79,.56]
export function catchTap(s){
 if(!s.live){s.live=true;s.t=0;s.results=[];return}
 const j=s.results.length,delta=s.t-(1.5+j*1.5)
 if(delta< -flights[j]||s.tap!=null)return
 s.tap=delta
}
export function gauntlet60(c,me,s,h,hud,finish){
 if(s.live)s.t+=h
 const t=s.t||0,j=Math.min(5,Math.max(0,Math.floor((t-.51)/1.5))),d=t-1.5-j*1.5
 const speed=107,rx=98-Math.max(0,.51-t)*speed,ry=146,rz=.292,qz=.20,qy=89
 const late= .08-j*.006,early=.14-j*.01
 if(s.live&&s.results.length===j&&d>=late){
 const ok=s.tap!=null&&s.tap>=-early&&s.tap<=late
 s.results.push(ok?(Math.abs(s.tap)<.045?100:70):0);s.tap=null
 }
 const score=s.results?.[j],cue=score!=null?(score===100?'CLEAN CATCH':score?'SECURED':'DROP'):!s.live?'READY':flights[j]>.8?'TOUCH PASS':'BULLET'
 field(c,false,'GAUNTLET   '+(j+1)+' / 6',cue,Math.max(.51,t)*speed)
 for(let i=0;i<6;i++){
 const delta=t-1.5-i*1.5,x=rx+89-delta*speed
 if(x< -30||x>350)continue
 const release=delta+flights[i]
 passer(c,me,'feed',x,qy,qz,release)
 drawCone(c,x-21,qy+1)
 }
 const gathering=Math.abs(d)<.5
 const tipped=score===0&&d>=0&&d<9/32
 if(tipped)pose(c,me,'tip',(Math.floor(d*32)+.01)/8,rx,ry,rz)
 else pose(c,me,!s.live?'stand':gathering?'receive':'run',gathering?d+.5:t*2+.08,rx,ry,rz)
 if(s.live&&d>=-flights[j]&&d<0){
 const a=contact(me,'feed',.48,rx+89-speed*d,qy,qz,true),b=contact(me,'receive',.5,rx,ry,rz)
 b.x-=d*speed
 fly(c,a,b,1+d/flights[j],flights[j]*22,.74+.09*(1+d/flights[j]))
 }
 // Keep the ball on the gloves until the input window closes. Each
 // discarded ball continues in world space while the next pass starts.
 if(s.live)for(let i=Math.max(0,j-1);i<=j;i++){
  const age=t-1.5*(i+1)
  if(age<0)continue
  const drop=s.results[i]===0,detach=drop?.08-i*.006:9/32
  if(age>=detach&&s.results[i]!=null){
   const dt=age-detach
   const m=contact(me,'receive',.5+detach-.00001,rx-speed*dt,ry,rz)
   loose(c,m,dt,drop?-39:-12,drop?-43:9,drop?151:144,.82)
  }
 }
 const caught=(s.results||[]).filter(Boolean).length
 hud(caught+'/6 caught',cue,!s.live?'Start run':s.tap!=null?'Locked':'Catch',!s.live||d>=-flights[j]&&d<=late&&score==null&&s.tap==null)
 if(t>=9.48)finish(Math.round(s.results.reduce((a,b)=>a+b,0)/6),caught+' of 6 caught in stride.')
}
// End-zone camera. A pass is graded where the receiver meets it.
const plays=[
 ['SHALLOW CROSS',3.55,191,29,93,98,false],
 ['DEEP SLANT',3.35,204,26,109,67,true],
 ['SPEED OUT',3.02,218,22,77,86,false],
 ['POST',2.88,193,20,104,73,true],
 ['SEAM',2.68,199,17,110,67,true],
 ['CROSSER',2.46,211,14,86,97,false]
]
function path(j,t){
 const [,duration,,,y0,y1]=plays[j],q=clamp(t/duration)
 const breakAt=[0,.24,.38,.47,.17,0][j]
 const x=27+260*(j===2?.45*q+.55*clamp((q-breakAt)/(1-breakAt)):q)
 return {x,y:y0+(y1-y0)*clamp((q-breakAt)/(1-breakAt))}
}
export function passTap(s,lob=false){
 if(!s.live){s.j=s.values.length;s.t=0;s.live=true;s.play=null;return}
 if(s.play)return
 const j=s.j,[,dur,mark,width,,,covered]=plays[j]
 const arrival=s.t+(lob?1.08:.68),at=path(j,arrival)
 const miss=at.x-mark,blocked=covered&&!lob
 const hit=Math.abs(miss)<=width&&!blocked
 const pts=hit?Math.round(100-40*(Math.abs(miss)/width)**1.6):0
 s.play={arrival,at,lob,blocked,pts,miss,label:blocked?'BATTED':hit?pts>90?'PERFECT':'COMPLETE':miss<0?'TOO EARLY':'TOO LATE'}
}
export function passing60(c,me,s,h,hud,finish){
 const j=s.live?s.j:s.values.length,[name,dur,mark,width,y0,y1,covered]=plays[j]
 if(s.live)s.t+=h
 const t=s.t||0
 if(s.live&&!s.play&&t>dur-.64)s.play={arrival:t,at:path(j,t),timeout:true,pts:0,label:'SACK'}
 const p=s.play,delta=p?t-p.arrival:-10
 const pos=path(j,t),z=.159+(pos.y-65)*.00135
 const windowY=path(j,dur*(mark-27)/260).y
 const msg=delta>=0?p.label:p?'IN FLIGHT':covered?'LOFT OVER SCREEN':'OPEN LANE'
 field(c,true,name,msg)
 rect(c,mark-width,windowY-8,width*2,17,'#f9cd384d')
 for(const d of [-1,1]){
  const x=mark+width*d
  line(c,x,windowY-9,x,windowY+9,gold,1.4)
  drawCone(c,x,windowY+10)
 }
 for(let n=0;n<=33;n++){const a=path(j,n/33*dur);if(a.x>pos.x)rect(c,a.x,a.y,2,1.1,'#efffdeba')}
 if(covered){
  rect(c,116,91,28,28,'#101d33');rect(c,118,93,24,22,'#bc4136')
  for(let x=120;x<142;x+=6)line(c,x,95,x+3,100,'#ffb48a',1.5)
  rect(c,112,118,36,2,'#122034')
  label(c,'UP',130,105)
 }
 const rec=p?.pts&&delta>=-.5&&delta<.5
 // Ease into the contact stride instead of switching foot phase on release.
 const shift=p?.pts?Math.round(p.arrival*2)-p.arrival*2:0
 const blend=p?.pts?clamp((delta+(p.lob?1.08:.68))/(p.lob?.58:.18)):0
 const phase=rec?delta+.5:t*2+.08+shift*blend*blend*(3-2*blend)
 pose(c,me,!s.live?'wrStand':rec?'wrReceive':'wrRun',phase,pos.x,pos.y,z)
 const qx=64,qy=162,qz=.316
 const release=p&&!p.timeout?delta+(p.lob?.80:.40):-1
 passer(c,me,'passer',qx,qy,qz,release)
 if(p&&!p.timeout&&release>=0){
  const a=contact(me,'passer',.48,qx,qy,qz,true)
  const b=contact(me,'wrReceive',.5,p.at.x,p.at.y,.159+(p.at.y-65)*.00135)
  // Early throws lead the route and late throws trail it.
  if(!p.pts&&!p.blocked){
   b.x-=Math.sign(p.miss)*Math.min(60,12+.85*(Math.abs(p.miss)-width))
   b.y-=6
  }
  const u=release/(p.lob?.8:.4)
  if(p.blocked){
   if(u<=.5)fly(c,a,{x:130,y:93},2*u,4,.9)
   else football(c,130-(u-.5)*40,Math.min(143,93+80*(u-.5)**2),u*6,.8)
  }
  else if(delta<0)fly(c,a,b,u,p.lob?40:9,1.14-.49*u)
  else if(!p.pts)loose(c,b,delta,(b.x-a.x)*.78,p.lob?80:8,p.at.y,.67)
 }
 rect(c,0,164,320,4,'#122132');rect(c,0,164,320*clamp(1-t/(dur-.64)),4,lime)
 hud((j+1)+'/6  '+name,delta>=0?msg+' +'+p.pts:msg,s.live?'Bullet':'Snap',!p)
 if(delta>.42){
 s.values.push(p.pts);s.live=false;s.play=null;s.t=0
 if(s.values.length===6)finish(Math.round(s.values.reduce((a,b)=>a+b,0)/6),s.values.filter(Boolean).length+' of 6 complete inside the window.')
 }
}
