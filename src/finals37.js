import {defeated} from './gestures38.js';
import {commissioner,cup} from './awards38.js';
import {drawRetro} from './arcade/retro.js';
import {pixText} from './arcade/pixfont.js';
import {lightingTier} from './light32.js';
const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
const gold='#ffda7d',navy='#081324',white='#fff9ec';
function tools(g,cam,team,away){
 const z=Math.min(cam.H/224,cam.W/334),w=cam.W/z,c=w/2;
 g.save();g.scale(z,z);g.translate(c,(cam.H/z-224)/2);g.imageSmoothingEnabled=false;
 const r=(x,y,a,b,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))};
 const txt=(t,x,y,s,color=white)=>pixText(g,t,x,y,s,color,'center');
 function person(n,x,y,k=1,f=1,i=0,near=false){
  const stub={fx:1,man:1,s:1.76*44/3.3,toScreen:()=>[x,y]};
  globalThis.__hybridPaint.scenePerson(g,stub,team,away,n,35.2+3.6*(i%9),near?1:-1,f,k);
 }
 return {r,txt,c,w,person};
}
export function finale(g,cam,cer,t,logo,solo,score,game){
 const team=cer.team,away=cer.away,cast=cer.cast??=globalThis.__hybridPaint?.stageCast?.(team,away);
 if(!cast?.players?.length)return false;
 const color=team.clr||'#143473',ac=team.ac||'#ab2748',name=String(team.name||team.ab).toUpperCase(),quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const fx=lightingTier(),rise=smooth((t-8.25)/.92);
 // The stage, hash marks and sidelines share one fixed midfield projection.
 const {W,H}=cam,s=Math.min(W/43,H/18.8),sq=W<H?.54:.305,depth=s*sq*53.3,top=(H-depth)/2;
 const field={...cam,s,man:.68,sq,depth,top,camX:50,fx:1,toScreen(x,y){return [W*.5+(x-50)*s,top+(y+26.65)*s*sq]}};
 const opponent=game.teams.user.ab===team.ab?game.teams.opp:game.teams.user;
 const stadium={user:{...team,isAway:false},opp:{...opponent,isAway:true}};
 drawRetro(g,field,null,stadium,game.g,{time:t,night:false,hype:1,noBoard:true,awards:team.ab,bench:{far:team,near:opponent},sb:cer.name,dpr:g.canvas.width/W});
 const {r,txt,c,w,person}=tools(g,cam,team,away);
 const z=Math.min(1,w/482),limit=w/(2*z);
 g.save();g.translate(0,100*(1-z));g.scale(z,z);
 // Press and the losing bench sit beyond the presentation.
 const sad=cer.losingPlayers?.length?cer.losingPlayers:(cer.losingPlayers=defeated(opponent.ab));
 const outer=Math.min(limit-49,221);
 for(let i=0;i<5;i++){
  const x=outer-32+i*15,y=52+Math.sin(i)*2;
  if(sad.length){const cell=sad[i%sad.length];g.drawImage(cell.atlas,0,0,96,112,x-12,y-27,24,28)}
  else globalThis.__hybridPaint.scenePerson(g,{fx:1,man:1,s:1.76*44/3.3,toScreen:()=>[x,y]},opponent,!away,i%2?'sit_towel':'sit_2',37+i*5.2,-1,-1,.26);
 }
 for(const d of [-1,1]){
  const x=d*outer;
  person('stand_helmet_1',x,84,.29,d,d>0?4:1);
  person(Math.sin(t*3+d)>.15?'reporter_talk':'reporter',x+d*14,84,.265,-d);
  person('tv_camera_2',x+d*30,85,.21,-d);
 }
 // A single black and gold backdrop, raised deck, podium and side stairs.
 r(-114,8,228,62,'#080e1c');r(-113,12,226,54,'#0f1724');
 for(const d of [-1,1]){
  r(d*111-1,14,2,53,gold);
  for(let i=0;i<4;i++)r(d*110-(d>0?1:0)-i*d*3,22+i*7,1,14,color);
  r(d*66-31,36,62,1,ac);r(d*66-31,38,62,1,gold);
 }
 if(logo)g.drawImage(logo,-15,14,30,30);else txt(team.ab,0,23,2);
 r(-114,66,228,2,gold);
 r(-93,86,186,23,'#09122680');r(-91,69,182,31,'#101721');
 r(-90,70,180,13,'#323b4e');r(-90,82,180,2,'#52607a');r(-90,94,180,1,gold);
 for(let i=0;i<5;i++){r(91+i*5,80+i*5,6,21-i*4,'#1a2434');r(91+i*5,80+i*5,6,2,'#728097')}
 r(-76,63,12,13,'#824529');r(-74,64,8,10,'#b46d39');r(-78,61,16,3,'#e7a352');
 r(-71,57,1,5,'#949eaf');r(-71,56,5,2,'#495363');
 function athlete(i,x,y,k){
  const a=cast.players[i%cast.players.length],age=t*a.sig.tempo+a.sig.beat+i*.385;
  const fr=a.frames[Math.floor(age*4)%a.frames.length].c;
  const hop=quiet?0:Math.max(0,Math.sin(age*5))*(2+rise*3)*(i%4===0?.25:1);
  g.fillStyle='#0a1a224d';g.beginPath();g.ellipse(x,y,7,1.7,0,0,7);g.fill();
  g.drawImage(fr.atlas,fr.x,fr.y,fr.w,fr.h,x+(fr.ox-72)*k,y-hop+(fr.oy-108)*k,fr.w*k,fr.h*k);
 }
 for(const [i,x] of [-53,-36,32,51,70].entries())athlete(i+3,x,74-(i%2)*3,.31);
 // The presenter climbs the right staircase. Only his feet drive lateral movement.
 const enter=sat((t-.2)/1.45),stairs=sat((t-1.65)/1.12),cross=sat((t-2.77)/3.25),hand=smooth((t-6.1)/2.1);
 const cx=160-45*enter-25*stairs-91*cross,cy=104-24*stairs+2*cross;
 const qx=-16,qy=82,frame=Math.round(6*rise),k=.35,[hx,hy]=cast.hands[frame];
 const walk=(45*enter+33*stairs+91*cross)/10.25;
 g.save();g.translate(cx,cy);g.scale(-.284,.284);
 commissioner(g,r,0,0,cross===1?0:walk,hand*(1-rise));g.restore();
 g.drawImage(cast.sheet,frame*88,0,88,116,qx-44*k,qy-108*k,88*k,116*k);
 g.save();g.translate((cx-5)*(1-hand)+(qx+hx*k)*hand,(cy-12)*(1-hand)+(qy-hy*k)*hand);
 // The silver mesh spans 40 units. Keep its grip anchored and its height near 28% of the standing QB.
 g.scale(.18,.18);cup(g,r,0,0,t);g.restore();
 for(const d of [-1,1]){
  r(d*86-3,81,6,6,'#171c24');r(d*86-2,81,4,2,gold);
  person('photographer_kneel',d*103,117,.225,-d,0,true);
  if(!quiet&&t>8.55&&t<13.4)for(let j=0;j<22;j++){
   const u=(t*1.35+j*.137)%1;
   r(d*86+Math.sin(j*76)*14*u,81-u*70+u*u*34,1,1+j%3,j%3?gold:white);
  }
 }
 // Staggered groups leave the stairs and trophy visible. The runners keep their own tempo.
 for(let row=0,i=0;row<4;row++){
  const n=[9,13,16,14][row],span=[77,133,205,182][row];
  for(let j=0;j<n;j++,i++){
   const x=span*(2*j/(n-1)-1)+Math.sin(i*42)*4,y=121+row*15+Math.sin(i*16)*4-6*Math.abs(x/span);
   if(row===1&&Math.abs(x)>90&&Math.abs(x)<118)continue;
   if((i+row)%3===1)person((Math.floor(t*3+i*.6)&1)?'cheer_1':'cheer_2',x,y,.31+(i%3)*.012,x<0?1:-1,i%9,true);
   else athlete(i+9+Math.floor(i/cast.players.length)*5,x,y,.315+(i%4)*.009);
  }
 }
 g.restore();
 if(!quiet)for(let i=0;i<(fx?155:64);i++){
  const y=(t*(29+i%27)+i*47)%229-5,x=((i*.61803)%1-.5)*w+Math.sin(i+t*3)*8;
  if(Math.abs(x)<21&&y<94)continue;
  r(x,y,1+Math.abs(Math.cos(t*5+i))*2,1+i%2,[gold,white,ac,color,gold][i%5]);
 }
 const own=cer.winner==='a'?'a':'h',opp=own==='a'?'h':'a';
 r(-c,0,w,14,'#060b14f7');r(-c,14,w,1,'#59677c');
 txt(team.ab+(cer.preview?'':' '+(score?.[own]??0)),-Math.min(c-34,172),4,1);
 txt(cer.preview?'CEREMONY PREVIEW':'Q4   0:00   FINAL',0,4,1,gold);
 txt((cer.preview?'':(score?.[opp]??0)+' ')+opponent.ab,Math.min(c-34,172),4,1);
 const mvp=t>=14&&cer.mvp;
 const title=String(cer.name||'Super Bowl').toUpperCase()+' CHAMPIONS';
 const size=Math.min(2,Math.floor((w-20)/(6*title.length)))||1;
 const half=Math.min(c-4,Math.max(119,title.length*size*3+10));
 r(-half,186,2*half,31,'#060b14ed');r(-half,186,half*2,1,gold);
 txt(title,0,190,size,gold);
 txt(mvp?'MVP  '+String(mvp).toUpperCase():t<8.2?'HERE COMES THE LOMBARDI TROPHY':name,0,206,1);
 if(solo&&t>2&&c>half+106){r(c-99,199,95,15,'#071123d9');txt('TAP TO CONTINUE',c-52,203,1,'#d3dff2')}
 g.restore();return true;
}
