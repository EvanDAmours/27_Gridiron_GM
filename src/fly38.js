import {drawPrecipitation} from './weather44.js';
import {stadiumTile} from './entrance-stands.js';
function bowl(home,away,night){
 const c=document.createElement('canvas');c.width=1200;c.height=928;
 const g=c.getContext('2d'),tile=stadiumTile({homeColor:home.clr,accent:home.ac,awayColor:away.clr,homeName:home.name.toUpperCase()});
 g.translate(600,464);
 function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 box(-600,-464,1200,928,'#071423');
 for(let j=-8;j<9;j++){
  box(j*77,-464,2,928,'#203147');box(-600,j*70,1200,2,'#203147');
 }
 function ring(w,h,r,color){g.beginPath();g.roundRect(-w,-h,2*w,2*h,r);g.fillStyle=color;g.fill()}
 ring(589,432,247,'#203040');ring(573,418,234,'#8093a1');ring(563,408,228,'#101e2b');
 // Map the same seating strips onto the straight sections and four rounded corners.
 const corner=document.createElement('canvas');corner.width=corner.height=230;
 const cg=corner.getContext('2d');cg.translate(0,229);
 for(let y=0;y<192;y+=8){
  const r=229-y;cg.save();
  for(let j=0;j<24;j++){
   cg.drawImage(tile,24*j,y,24,8,0,-r,r*.066+1,9);cg.rotate(Math.PI/48);
  }
  cg.restore();
 }
 for(let i=0;i<4;i++){
  g.save();g.rotate(i*Math.PI/2);
  const a=i%2?177:322,b=i%2?551:406;
  g.drawImage(tile,-a,-b,a*2,192);g.drawImage(corner,a,-b);g.restore();
 }
 ring(358,213,38,'#294b42');
 for(const d of [-1,1])for(let j=-2;j<=2;j++){
  box(j*130-41,d*382,82,7,'#b7d6ea');box(j*130-41,d*382,82,3,'white');
 }
 if(night)box(-600,-464,1200,928,'#04112e55');
 return c;
}
import {arrivalArt,arrivalField} from './arcade/retro.js';
import {pixShadow,pixWidth} from './arcade/pixfont.js';
import {drawScenePerson,loadScenePeople} from './scene-people.js';
const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)};
export function flyover(home,away,options={}){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const c=document.createElement('canvas'),g=c.getContext('2d'),field=document.createElement('canvas');
 field.width=1596;field.height=720;
 const fg=field.getContext('2d'),start=performance.now();
 let frame,skip=quiet,ready=false,closed=false,crews=false,dirty=false,art=false,deck,last=-1,release,finished=false,label=null,labelKey='';
 const duration=5.1;
 let progress=0;
 function report(n,total){progress=Math.max(progress,n/Math.max(1,total))}
 function people(){crews=true;if(art)dirty=true}
 function advance(){
  if(!ready||finished)return;
  finished=true;release?.();
 }
 function cancel(){
  if(closed)return;
  closed=true;cancelAnimationFrame(frame);c.remove();release?.();deck=null;label=null;
  field.width=c.width=1;
 }
 function reveal(){
  if(closed)return;
  cancelAnimationFrame(frame);
  if(quiet||skip){cancel();return}
  c.style.transition='opacity 220ms ease-out';c.style.opacity='0';c.style.pointerEvents='none';
  setTimeout(cancel,260);
 }
 function finish(){
  ready=true;
  if(skip||closed||performance.now()-start>=duration*1000){finished=true;return}
  return new Promise(ok=>{release=ok});
 }
 function paint(now){
  if(closed)return;
  const t=Math.max(0,(now-start)/1000);
  if(t>=duration)advance();
  frame=requestAnimationFrame(safe);
  const host=options.host?.isConnected?options.host:null,W=Math.max(1,host?host.clientWidth:innerWidth),H=Math.max(1,host?host.clientHeight:innerHeight),portrait=H>W;
  const dpr=Math.min(2,globalThis.devicePixelRatio||1,1536/Math.max(W,H));
  const width=Math.round(W*dpr),height=Math.round(H*dpr);
  if(!dirty&&width===c.width&&height===c.height&&(quiet||now-last<14))return;
  last=now;
  if(width!==c.width||height!==c.height){c.width=width;c.height=height}
  // (the field picture is drawn once its art has decoded, and again only when the crews arrive: drawing it
  // before would decode images on the spot and stall the flyover)
  if(dirty){
   arrivalField(fg,home,away,{...options,time:t,hype:.35},crews?drawScenePerson:null);
   dirty=false;
  }
  // A high establishing view, a pass over the home end line, then the near bench.
  const u=quiet?0:smooth(t/2.65),v=quiet?0:smooth((t-2.20)/2.95);
  const drift=quiet?0:Math.max(0,t-duration);
  const across=portrait?H:W,along=portrait?W:H;
  const wide=Math.min(across/1100,along/555),close=Math.min(across/355,along/236);
  const scale=wide+(close-wide)*u+v*(Math.min(across/320,along/198)-close);
  const angle=(portrait?Math.PI/2:0)-.24*(1-u)+.048*Math.sin(t*.65)*(quiet?0:1);
  const focusX=-235*u+232*v+Math.sin(drift*.3)*74;
  const focusY=18*u+78*v+Math.sin(drift*.55)*15;
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#071423';g.fillRect(0,0,W,H);
  g.save();g.translate(W/2,H*(portrait?.46:.465));
  g.rotate(angle);g.scale(scale,scale*(.76-.13*u));g.translate(-focusX,-focusY);
  g.imageSmoothingEnabled=true;g.drawImage(deck,-600,-464);
  if(art)g.drawImage(field,-348,-191,696,382);
  g.restore();
  const shade=g.createLinearGradient(0,H-92,0,H);
  shade.addColorStop(0,'#06101a00');shade.addColorStop(1,'#06101af4');
  g.fillStyle=shade;g.fillRect(0,H-92,W,92);
  drawPrecipitation(g,{W,H,fx:1},{wx:options.wx,time:t,reducedMotion:quiet}); // (V44 weather: falling over the stadium, under the labels)
  // (the arcade's block letters, like the scoreboard: no smooth type. Plotted once into a strip and reused
  // until the words or the screen change, not a few thousand little squares every frame)
  const status=ready?'TAP TO SKIP':progress>=1?'PREPARING PLAYERS':progress?'LOADING ROSTERS '+Math.round(progress*100)+'%':'PREGAME - LOADING ROSTERS';
  const key=W+'x'+H+'|'+status;
  if(key!==labelKey){
   labelKey=key;label??=document.createElement('canvas');label.width=W;label.height=64;
   const lg=label.getContext('2d'),x=Math.round(Math.max(16,W*.05)),big=W>=560?3:2,small=2,top=H-64;
   lg.clearRect(0,0,W,64);
   pixShadow(lg,away.ab+' AT '+home.ab,x,H-28-7*big-top,big,'#fff','left','#000a');
   pixShadow(lg,status,x,H-12-7*small-top,small,'#ffda7d','left','#000a');
   const nm=String(home.name||'').toUpperCase();let np=big;while(np>1&&pixWidth(nm,np)>W*.4)np--;
   if(pixWidth(nm,np)<=W*.45)pixShadow(lg,nm,W-x,H-28-7*np-top,np,'#fff','right','#000a');
  }
  g.imageSmoothingEnabled=false;g.drawImage(label,0,H-64);
  g.fillStyle=home.ac||'#edb344';g.fillRect(0,H-3,W*(ready?1:Math.min(.97,.1+.87*progress)),3);
 }
 function safe(now){try{paint(now)}catch(e){console.warn('Arrival camera',e);cancel()}}
 try{
  arrivalArt(home,away,options.wx).then(()=>{art=true;dirty=true});
  if(options.original)loadScenePeople([{team:home.ab,kit:'home'},{team:away.ab,kit:'away'}]).then(people,()=>{});
  deck=bowl(home,away,options.night);
  /* (in the game's own window: full screen only when the game is) */
  c.style.cssText=(options.host?'position:absolute;inset:0;z-index:6;':'position:fixed;inset:0;z-index:99999;')+'width:100%;height:100%;display:block;background:#081423;touch-action:manipulation';
  c.onpointerdown=()=>{skip=true;advance()};
  (options.host||document.body).append(c);safe(start);
 }catch(e){console.warn('Arrival camera',e);cancel()}
 return {report,finish,people,reveal,cancel};
}
