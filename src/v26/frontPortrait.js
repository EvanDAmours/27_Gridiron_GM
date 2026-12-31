// Native front-facing career render, based on the approved V4.1 standing art.
// This is a separate portrait layer; never use it as an action frame or limb rig.
import {normalize,SKIN_TONES,HAIR_COLORS,EQUIPMENT_COLORS,JERSEY_COLORS,PANTS_COLORS} from './appearance.js';
import {buildPlayer,toCanvas} from './player.js';
import {renderMesh} from './raster.js';
import {uniformFor} from './teamUniforms.js';
import {paintNumber,digitsPixels} from './pixels.js';
const WIDTH=128,HEIGHT=256;
function shade(hex,n){const a=parseInt(hex.slice(1),16);return '#'+[a>>16&255,a>>8&255,a&255].map(x=>Math.max(0,Math.min(255,x+n)).toString(16).padStart(2,'0')).join('');}
function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function poly(ctx,pts,c){ // rasterize on native pixel grid, never antialias
 ctx.fillStyle=c; const min=Math.floor(Math.min(...pts.map(p=>p[1]))),max=Math.ceil(Math.max(...pts.map(p=>p[1])));
 for(let y=min;y<max;y++){let xs=[]; for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[j],[d,e]=pts[i]; if((b<=y+.5&&e>y+.5)||(e<=y+.5&&b>y+.5))xs.push(a+(y+.5-b)*(d-a)/(e-b));} xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>l)ctx.fillRect(l,y,r-l,1);}}
}
// Native varsity numbers: 7 x 11 cells, stepped corners, consistent strokes.
const DIGITS=['0111110/1111111/1100011/1100011/1100011/1100011/1100011/1100011/1100011/1100011/1111111/0111110', '0011000/0111000/1111000/1111000/0011000/0011000/0011000/0011000/0011000/0011000/1111111/1111111', '0111110/1111111/1100011/0000011/0000011/0000110/0011100/0111000/1100000/1100000/1111111/1111111', '1111110/1111111/0000011/0000011/0000011/0111110/0111110/0000011/0000011/0000011/1111111/1111110', '1100011/1100011/1100011/1100011/1100011/1111111/1111111/0000011/0000011/0000011/0000011/0000011', '1111111/1111111/1100000/1100000/1100000/1111110/1111111/0000011/0000011/1100011/1111111/0111110', '0111110/1111111/1100000/1100000/1100000/1111110/1111111/1100011/1100011/1100011/1111111/0111110', '1111111/1111111/0000011/0000110/0000110/0001100/0001100/0011000/0011000/0110000/0110000/0110000', '0111110/1111111/1100011/1100011/1100011/0111110/0111110/1100011/1100011/1100011/1111111/0111110', '0111110/1111111/1100011/1100011/1100011/1111111/0111111/0000011/0000011/0000011/1111111/0111110'];
function glyph(ctx,n,x,y,s,col){DIGITS[n].split('/').forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1'){let l=Math.round(x+i*s),t=Math.round(y+j*s),rr=Math.round(x+(i+1)*s),bb=Math.round(y+(j+1)*s);if(rr>l&&bb>t)rect(ctx,l,t,rr-l,bb-t,col)}}));}
function numeral(ctx,n,x,y,s,col){let z=String(n);let left=x-Math.floor((z.length*7+(z.length-1))*s/2);for(let i=0;i<z.length;i++)glyph(ctx,+z[i],left+i*8*s,y,s,col);}
function render(ctx,raw,{team='NYG',kit='home',customKit=false,helmetOn=false}={}){
 const config=normalize(raw),u=uniformFor(team,{away:kit==='away'});
 const c={...config,jerseyHex:customKit?(config.jerseyHex||JERSEY_COLORS[config.jerseyColor]):u.jersey,pantsHex:customKit?(config.pantsHex||PANTS_COLORS[config.pantsColor]):u.pants,stripeHex:customKit?(config.stripeHex||u.sleeve):u.sleeve,numberHex:config.numberHex||u.number,sockHex:config.sockHex||u.socks};
 const skin=c.skinHex||SKIN_TONES[c.skinTone],hair=HAIR_COLORS[c.hairColor],beard=HAIR_COLORS[c.facialHairColor],jersey=c.jerseyHex||JERSEY_COLORS[c.jerseyColor],pants=c.pantsHex||PANTS_COLORS[c.pantsColor],outline='#14151c',sock=c.sockHex,cleat='#e8e9e5';
 const sk=[shade(skin,-55),shade(skin,-31),skin,shade(skin,22),shade(skin,40)],h=[shade(hair,-21),hair,shade(hair,23),shade(hair,43)],j=[shade(jersey,-57),shade(jersey,-29),jersey,shade(jersey,25),shade(jersey,51)],p=[shade(pants,-76),shade(pants,-42),pants,shade(pants,20),shade(pants,36)];
 const b=c.build==='lean'?-.105:c.build==='power'?.115:0;
 const P=(pts,col)=>poly(ctx,pts,col),R=(x,y,w,hh,col)=>rect(ctx,x,y,w,hh,col);
 const B=(pts,col)=>P(pts.map(([x,y])=>[Math.round(64+(x-64)*(1+b)),y]),col);
 const BR=(x,y,w,hh,col)=>{let a=Math.round(64+(x-64)*(1+b)),e=Math.round(64+(x+w-64)*(1+b));R(a,y,Math.max(1,e-a),hh,col)};
 const mirror=pts=>pts.map(([x,y])=>[128-x,y]);
 const pair=(pts,col)=>{B(pts,col);B(mirror(pts),col)};
 const legPair=(pts,col)=>pair(pts.map(([x,y])=>[x+Math.round(Math.max(0,Math.min(1,(y-184)/51))*7),y]),col);
 // Neutral lower-leg alignment: knee, calf and ankle share a vertical axis.
 legPair([[39,153],[62,157],[61,177],[55,193],[54,213],[50,224],[33,224],[30,214],[32,199],[35,183]],outline);
 legPair([[40,155],[59,158],[57,176],[52,194],[51,211],[48,220],[35,220],[33,212],[35,199],[38,181]],sock);
 legPair([[38,180],[45,180],[43,194],[39,205],[40,217],[35,218],[33,211],[35,198]],shade(sock,-24));
 legPair([[49,188],[52,190],[50,209],[47,216],[43,216],[44,201]],shade(sock,25));
 legPair([[32,216],[51,216],[49,236],[45,240],[32,238],[30,231]],outline);
 legPair([[34,218],[49,218],[48,229],[45,237],[33,235],[32,230]],'#f3f1ec');
 legPair([[34,222],[49,222],[48,225],[34,225]],'#b8c0c8');
 legPair([[34,229],[47,229],[46,232],[33,232]],'#a5aab3');
 // Footwear angled away from centre, with layered leather, soles and laces.
 legPair([[32,235],[47,234],[50,239],[51,249],[48,253],[22,253],[20,249],[23,244],[29,240]],outline);
 legPair([[32,237],[45,236],[47,241],[47,248],[44,250],[23,250],[24,246],[32,242]],cleat);
 legPair([[33,238],[41,237],[43,240],[37,243],[27,245],[25,249],[23,249],[24,246]],'#fcfcf7');
 legPair([[22,249],[48,248],[48,251],[23,251]],'#9ba7b4');
 legPair([[33,239],[41,239],[41,241],[32,241]],shade(sock,-8));
 legPair([[29,243],[37,242],[37,244],[29,245]],shade(sock,-8));
 legPair([[25,247],[30,245],[32,247],[30,249],[24,249]],shade(sock,8));
 // Pants and knee pads, split at crotch, dark pocket seams, angular cloth folds.
 B([[37,110],[91,110],[95,136],[92,160],[88,185],[80,188],[68,185],[64,163],[60,185],[48,188],[36,184],[33,160],[32,136]],outline);
 B([[39,113],[89,113],[92,136],[88,160],[85,182],[80,184],[70,182],[67,161],[64,152],[61,161],[58,182],[48,184],[39,181],[36,160],[35,136]],p[2]);
 B([[39,114],[89,114],[90,120],[38,120]],p[0]);B([[40,119],[88,119],[88,122],[40,122]],p[3]);B([[58,120],[70,120],[70,123],[58,123]],p[1]);
 B([[41,121],[49,121],[49,132],[44,147],[44,170],[40,179],[37,157],[37,136]],p[1]);
 B([[87,121],[81,121],[79,134],[84,148],[82,170],[84,180],[88,158],[90,136]],p[1]);
 B([[52,121],[61,122],[62,133],[59,144],[56,156],[56,166],[51,169],[49,153],[51,136]],p[3]);
 B([[76,121],[67,122],[66,133],[69,144],[72,156],[72,166],[77,169],[79,153],[77,136]],p[3]);
 B([[59,139],[69,139],[70,151],[66,156],[64,162],[61,155],[58,151]],p[0]);
 pair([[40,137],[54,136],[57,140],[57,153],[53,157],[40,156],[38,152]],shade(pants,-21));
 pair([[42,139],[53,138],[55,142],[55,151],[51,154],[42,152],[40,150]],p[3]);
 pair([[42,143],[54,142],[54,145],[41,146]],p[2]);
 pair([[42,151],[49,150],[52,152],[52,154],[42,154]],p[1]);
 pair([[40,163],[53,161],[55,165],[55,178],[50,181],[40,179]],shade(pants,-18));
 pair([[42,165],[51,164],[53,166],[52,177],[49,179],[42,177]],p[3]);
 pair([[43,168],[51,167],[50,171],[43,172]],p[4]);
 pair([[39,122],[42,124],[40,139],[42,159],[44,177],[42,179],[39,162],[37,139]],u.pantsStripe);
 // V6.2 front waist gear uses the same standing anatomy and stays behind the hands.
 const colorFor=(value,original)=>value==='team'?jersey:value==='original'?original:EQUIPMENT_COLORS[value]||original;
 if(c.towel!=='none'&&c.towel!=='back'){
  const x=c.towel==='right-hip'?42:c.towel==='left-hip'?78:c.handWarmer==='front'?75:59,tc=colorFor(c.towelColor,'#eeeeee');
  B([[x-5,116],[x+8,116],[x+9,138],[x+5,149],[x-6,147],[x-7,136]],outline);
  B([[x-4,118],[x+6,118],[x+7,137],[x+4,147],[x-4,145],[x-5,135]],tc);
  B([[x-3,120],[x,119],[x+1,143],[x-3,144]],shade(tc,25));
  B([[x+4,121],[x+6,122],[x+7,137],[x+4,146]],shade(tc,-30));
 }
 if(c.handWarmer==='front'){
  const hc=colorFor(c.handWarmerColor,'#272930');
  B([[46,118],[82,118],[86,123],[82,134],[46,134],[42,129],[42,123]],outline);
  B([[47,120],[81,120],[83,124],[80,131],[47,131],[45,127],[45,123]],hc);
  B([[48,120],[80,120],[81,123],[47,123]],shade(hc,28));
  B([[48,129],[79,129],[79,131],[48,131]],shade(hc,-29));
 }
 // Arms. Separate biceps and forearms, custom skin shades and less squared-off hands.
 pair([[19,65],[37,65],[39,84],[35,101],[30,111],[29,126],[31,133],[27,150],[18,154],[11,147],[11,133],[14,120],[13,105],[15,89]],outline);
 // Tint the arm base itself before drawing seam highlights. This covers
 // the exact scaled silhouette, including individual pixels at the cuff.
 for(const suffix of ['Right','Left']){
  const style=c['armSleeve'+suffix],tone=c['armSleeveColor'+suffix];
  const fabric=tone==='team'?jersey:EQUIPMENT_COLORS[tone];
  const arm=(pts,col)=>{
   pts=suffix==='Right'?pts:mirror(pts);
   const shades=[-48,-30,0,22,35],cloth=shade(fabric,shades[sk.indexOf(col)]||0);
   B(pts,col);
   if(style==='none')return;
   ctx.save();ctx.beginPath();
   const start=style==='forearm'?107:68,end=style==='upper'?108:136;
   ctx.rect(0,start,128,end-start);ctx.clip();B(pts,cloth);ctx.restore();
  };
 arm([[21,69],[34,69],[36,85],[32,99],[27,111],[26,125],[27,135],[24,146],[19,150],[14,145],[14,133],[17,120],[16,105],[18,89]],sk[2]);
 arm([[19,79],[23,77],[22,94],[19,105],[19,117],[16,122],[16,104]],sk[3]);
 arm([[32,75],[35,83],[32,99],[27,109],[25,111],[24,104],[28,94]],sk[1]);
 arm([[18,109],[24,111],[25,119],[23,128],[18,130],[15,128],[17,119]],sk[1]);
 arm([[17,126],[21,125],[23,131],[21,139],[16,142],[14,137]],sk[3]);
 }
 // wrist wraps separate from fingered glove; wearer left is image right.
 for(const side of ['right','left']){
  const Q=(pts,col)=>B(side==='right'?pts:mirror(pts),col);
  const eq=EQUIPMENT_COLORS[c.wristbandColor];
  if(c.wristbands==='both'||c.wristbands===side){Q([[13,126],[27,125],[29,128],[28,134],[13,135],[11,132]],outline);Q([[14,127],[26,127],[26,132],[13,133]],eq);Q([[14,127],[25,127],[25,129],[14,130]],shade(eq,33));}
  const g=c.gloves==='none'?skin:c.gloves==='white'||c.gloves==='original'?'#e9e9e4':EQUIPMENT_COLORS[c.gloves]||'#2b3037';
  Q([[13,135],[27,134],[30,138],[31,145],[28,148],[25,146],[25,153],[21,157],[16,155],[12,151],[10,145],[10,139]],outline);
  Q([[14,137],[26,136],[28,139],[28,145],[26,144],[23,141],[21,144],[23,150],[21,154],[17,152],[13,148],[12,142]],g);
  Q([[13,138],[19,137],[20,141],[17,145],[16,150],[13,147],[12,142]],shade(g,27));
  Q([[21,145],[23,147],[23,152],[21,154],[19,152],[19,149]],shade(g,-40));
  Q([[15,146],[16,150],[18,152],[17,154],[15,152],[13,149]],shade(g,-43));
  Q([[24,137],[27,139],[28,144],[26,145],[24,141]],shade(g,-25));
  Q([[14,139],[21,138],[23,140],[21,142],[14,143]],shade(g,-22));
  for(const [i,x] of [13,16,19,22].entries()){
   const y=[146,149,151,149][i];
   Q([[x,144],[x+2,144],[x+2,y],[x,y]],shade(g,i%2?-8:12));
   Q([[x+2,146],[x+3,145],[x+3,y+1],[x+2,y+1]],shade(g,-76));
  }
 }
 // V6.2 arm fabric follows the original arm polygon, with separate wearer sides.
 for(const side of ['right','left']){
  const suffix=side==='right'?'Right':'Left',style=c['armSleeve'+suffix],color=c['armSleeveColor'+suffix];
  const eq=color==='team'?jersey:EQUIPMENT_COLORS[color],band=c.elbowBandColor==='team'?jersey:EQUIPMENT_COLORS[c.elbowBandColor];
  const Q=(pts,col)=>B(side==='right'?pts:mirror(pts),col);
  if(style==='full'||style==='upper'){
   Q([[21,71],[34,71],[36,85],[32,99],[27,110],[17,108],[16,105],[18,89]],eq);
   Q([[19,84],[22,84],[21,95],[19,105],[17,106],[17,101]],shade(eq,25));
   Q([[32,85],[35,85],[32,99],[28,108],[25,109],[27,98]],shade(eq,-32));
  }
  if(style==='full'||style==='forearm'){
   Q([[17,106],[27,109],[26,125],[25,126],[16,126],[17,120]],eq);
   Q([[17,108],[20,109],[19,119],[17,124],[16,124]],shade(eq,25));
   Q([[24,110],[27,110],[26,125],[23,125],[23,119]],shade(eq,-30));
  }
  if(c.armBands==='both'||c.armBands===side){
   const ink=c.armBandColor==='team'?jersey:EQUIPMENT_COLORS[c.armBandColor];
   Q([[18,88],[34,91],[32,97],[17,94]],shade(ink,-34));
   Q([[18,89],[32,92],[31,96],[17,93]],ink);
   Q([[19,89],[22,90],[21,94],[18,93]],shade(ink,26));
  }
  if(c.elbowBands==='both'||c.elbowBands===side){
   Q([[16,102],[29,105],[27,111],[16,108]],shade(band,-30));
   Q([[17,103],[28,106],[27,109],[17,107]],band);
  }
 }
 // Neck underneath jersey, padded silhouette.
 P([[51,37],[77,37],[77,48],[84,53],[74,62],[54,62],[44,53],[51,48]],outline);
 P([[53,40],[75,40],[74,49],[81,53],[72,57],[56,57],[47,53],[54,49]],sk[1]);
 P([[56,42],[71,42],[71,50],[65,54],[57,51]],skin);
 B([[47,49],[54,53],[64,57],[74,53],[81,49],[99,50],[108,55],[112,63],[112,76],[106,84],[95,87],[91,104],[92,114],[86,120],[42,120],[36,114],[37,104],[33,87],[22,84],[16,76],[16,63],[20,55],[29,50]],outline);
 B([[47,51],[54,55],[64,60],[74,55],[81,51],[98,52],[106,57],[109,64],[109,75],[104,81],[94,84],[89,103],[89,113],[84,117],[44,117],[39,112],[40,103],[34,84],[24,81],[19,75],[19,64],[22,57],[30,52]],j[2]);
 // Shoulder pads curve into the chest; jersey seam and folds.
 pair([[22,64],[27,58],[35,54],[46,54],[49,57],[41,60],[34,59],[28,64],[25,70],[21,70]],j[3]);
 pair([[25,61],[31,57],[39,56],[42,57],[34,59],[28,64]],j[4]);
 pair([[19,74],[23,77],[34,79],[39,75],[41,80],[35,84],[24,81]],j[0]);
 pair([[39,80],[43,83],[45,95],[43,107],[48,114],[42,114],[39,110]],j[1]);
 pair([[47,66],[53,63],[57,65],[53,67],[47,73],[43,76],[43,72]],j[3]);
 pair([[42,109],[49,111],[56,110],[59,113],[51,115],[44,114]],j[1]);
 B([[52,104],[75,104],[75,107],[53,107]],j[1]);
 B([[55,109],[73,109],[71,111],[58,111]],j[3]);
 // Contrasting shoulder stripes with multiple tones instead of floating blocks.
 pair([[20,69],[26,73],[35,76],[37,80],[24,77],[20,74]],c.stripeHex||'#e5e5e6');
 pair([[20,75],[26,78],[36,81],[35,83],[24,81],[19,78]],c.stripeHex?shade(c.stripeHex,-45):'#a6afc0');
 // Collar and number. Wide varsity digits sit beneath the jewelry.
 P([[47,50],[53,55],[61,59],[64,60],[67,59],[75,55],[81,50],[81,54],[76,59],[69,64],[64,65],[59,64],[52,59],[47,54]],j[0]);
 P([[50,51],[55,55],[61,58],[64,59],[67,58],[73,55],[78,51],[78,53],[73,57],[68,61],[64,62],[60,61],[55,57],[50,53]],'#c7d1db');
 const ink=c.numberHex;paintNumber(ctx,c.number,[44,80,40,30],ink,u.numberEdge);
 // Curved sleeve print. Compress the outer columns and shade the
 // receding side while keeping digit order on both shoulders.
 const span=String(c.number).length*6-1;
 for(const sign of [-1,1]){
  const center=Math.round(64+sign*35*(1+b));
  for(const [x,y] of digitsPixels(c.number,[0,0,span,7])){
   const t=(sign>0?x:span-1-x)/(span-1);
   const row=j=>Math.round(57+4*t*t+j*(1.42-.4*t));
   const start=k=>Math.round((k-span/2)*(1.12-.12*sign*(k-span/2)/span));
   R(center+start(x),row(y),Math.max(1,start(x+1)-start(x)),row(y+1)-row(y),shade(ink,-Math.round(t*t*61)));
  }
 }
 // The long side locks fall behind the ears. Only the fringe overlaps the face.
 const style=c.hairStyle;
 if(style==='dreadlocks'||style==='twists'){
  const twist=style==='twists';
  for(const side of [-1,1])for(let i=2;i>=0;i--){
   const x=side<0?43-4*i:80+4*i,y=(helmetOn?27:15)+i*3,end=(twist?39:47)+[0,3,-2][i];
   if(helmetOn&&end-y<4)continue;
   R(x,y,5,end-y,h[0]);R(x+1,y+1,3,end-y-3,h[1]);
   R(x+1,end,3,1,h[0]);
   for(let t=y+2;t<end-3;t+=6)R(x+1,t,1,twist?2:3,h[2]);
  }
 }
 if(!helmetOn){
 // Head with anatomically stepped cheekbones, neck shadow, face shapes.
 const jaw=c.faceShape==='oval'?3:c.faceShape==='angular'?1:0;
 P([[47,11],[80,11],[84,18],[84,27],[89,29],[89,38],[84,42],[80-jaw,47],[72,52],[57,52],[48+jaw,47],[44,42],[39,38],[39,29],[44,27],[44,18]],outline);
 P([[49,13],[78,13],[82,19],[82,30],[86,30],[86,37],[81,40],[78-jaw,46],[71,49],[57,49],[50+jaw,45],[47,40],[42,37],[42,30],[46,30],[46,19]],skin);
 P([[47,21],[51,19],[53,21],[51,27],[51,36],[55,42],[55,46],[51,44],[48,39],[46,34]],sk[3]);
 P([[77,18],[81,21],[81,33],[78,40],[76-jaw,45],[70,48],[64,49],[64,46],[70,44],[74,37],[76,29]],sk[1]);
 // Match the earlobe centres to the two independent jewellery slots.
 for(const x of [43,85]){
  const d=x<64?1:-1;
  const ear=(points,col)=>P(points.map(([u,v])=>[x+d*u,v]),col);
  ear([[-5,30],[-2,27],[3,27],[4,40],[2,43],[-2,43],[-5,39]],outline);
  ear([[-4,31],[-2,29],[3,29],[4,37],[3,40],[1,42],[-2,41],[-4,38]],skin);
  ear([[-3,31],[2,30],[3,34],[1,36],[-1,34],[-2,36]],sk[1]);
  R(x-2,30,4,1,sk[3]);R(x-1,36,2,1,sk[3]);
 }
 // Solid silhouette first. Use hair shades for seams, including light colours.

 const cap=()=>{
  P([[43,28],[43,15],[47,9],[53,6],[75,6],[82,10],[85,15],[85,28],[81,29],[79,20],[49,20],[47,29]],h[0]);
  P([[45,24],[45,15],[50,10],[55,8],[74,8],[80,11],[83,16],[83,24],[80,22],[78,18],[50,18],[48,23]],h[1]);
 };
 if(style==='shaved'){
  P([[48,16],[54,12],[74,12],[80,16],[79,19],[72,16],[56,16],[49,19]],sk[1]);
 }else if(style==='mohawk'){
  P([[54,20],[56,10],[59,3],[62,4],[65,0],[69,3],[72,10],[74,20]],h[0]);
  for(let i=0;i<4;i++){const y=[8,5,3,7][i];R(58+i*3,y,3,18-y,h[1]);R(58+i*3,y+1,1,5,h[2])}
 }else{
  cap();
  if(style==='braids'){
   // Curved cornrows with a dark part between the raised plaits.
   P([[43,24],[43,14],[49,8],[59,5],[69,5],[79,8],[85,14],[85,25],[78,20],[50,20]],h[0]);
   for(const side of [-1,1])for(let i=0;i<4;i++){
    const end=[18,19,21,28][i],start=6+i;
    for(let y=start;y<=end;y++){
     const t=(y-start)/(end-start),x=Math.round(63.5+side*(2.5+i*3.15+(i*2.82+.45)*Math.sin(t*1.72)));
     const u=(y-start)%4,dx=(u<2?-1:1)*side;
     R(x-2,y,5,1,h[1]);R(x+(dx>0?0:-2),y,2,1,u%2?h[1]:h[2]);
     R(x+(dx>0?-2:2),y,1,1,h[0]);
     if(u===0&&y<14)R(x,y,1,1,h[3]);
    }
   }
  }else if(['twists','dreadlocks'].includes(style)){
   const twist=style==='twists';
   for(let i=0;i<8;i++){
    const x=44+i*5,y=[12,8,6,5,5,6,8,12][i],end=(twist?21:22)+[1,0,2,-1,1,-1,1,0][i];
    if(helmetOn&&end-y<4)continue;
   R(x,y,5,end-y,h[0]);R(x+1,y-1,3,1,h[0]);R(x+1,y+1,3,end-y-2,h[1]);
    for(let j=y+2;j<end-2;j+=twist?4:7){
     R(x+1,j,2,twist?2:Math.min(4,end-j-1),h[2]);
     if(twist){R(x+2,j+1,2,1,h[2]);R(x+1,j+2,1,1,h[0])}
    }
   }
  }else if(style==='curly-top'||style==='afro'){
   const big=style==='afro';
   let seed=big?304:918;
   const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
   const puff=(x,y,r,c)=>{
    for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt((r+.2)**2-j*j));R(x-w,y+j,w*2+1,1,c)}
   };
   if(big){
    P([[37,23],[38,13],[46,6],[59,2],[70,2],[82,5],[90,13],[91,24],[82,29],[78,20],[50,20],[44,29]],h[0]);
    for(let i=0;i<=28;i++){const a=i*.15-.52;puff(Math.round(64+26*Math.cos(a)),Math.round(21-15*Math.sin(a)),3+rand(2),h[0])}
   }
   for(let y=big?7:5;y<=(big?25:18);y+=big?3:4){
    const radius=big?Math.round(26*Math.sqrt(1-((y-19)/16)**2)):y===5?11:y===9?17:18;
    for(let x=64-radius+rand(3);x<=64+radius;x+=3+rand(4)){
     if(y>=20&&Math.abs(x-64)<18)continue;
     const cy=y+rand(3)-1,r=big?2+rand(2):2+rand(3);
     puff(x,cy,r,h[0]);puff(x,cy-1,r-1,h[1]);
     if(rand(4)&&cy<19){R(x-1,cy-r,1+rand(3),1,h[2]);R(x-2,cy-r+1,1,1+rand(2),h[2])}
     if(!big){R(x,cy,2,1,h[0]);R(x+1,cy-1,1,1,h[2])}
    }
   }
  }else if(style==='long'||style==='side-part'){
   for(let j=0;j<3;j++)P([[51,13+j*3],[57,8+j*3],[68,7+j*3],[78,10+j*3],[81,14+j*3],[74,11+j*3],[59,10+j*3]],j===2?h[0]:h[2]);
   R(54,10,2,9,h[0]);
   if(style==='long')for(const x of [40,80]){
    R(x,19,8,31,h[0]);R(x+1,47,6,6,h[0]);R(x+1,20,5,26,h[1]);
    R(x+2,21,1,18,h[2]);R(x+4,32,1,15,h[2]);
   }
  }else if(style==='waves'){
   for(let y=10;y<18;y+=3)for(let x=49;x<79;x++)R(x,y+Math.round(Math.sin(x*.54)),1,1,h[2]);
  }else{
   if(style==='crew-cut'){R(49,6,30,9,h[0]);R(51,7,26,9,h[1]);R(52,8,21,1,h[2]);}
   for(let y=10;y<17;y+=2)for(let x=50+y%3;x<78;x+=3){
    const v=(x*19+y*13)%7;R(x,y,1,style==='crew-cut'?3:1,v<3?h[2]:h[0]);
   }
   if(style==='short-fade')for(const x of [45,80]){R(x,19,3,7,h[2]);R(x,24,3,3,h[3]);for(let r=0;r<5;r++)R(x+(r%2),19+r,1,1,h[1])}
  }
 }
 // Brows, smaller eyes, nose plane, cheeks, restrained mouth.
 R(51,26,10,3,h[0]);R(67,26,10,3,h[0]);
 R(51,31,10,4,'#e7ded1');R(67,31,10,4,'#e7ded1');
 R(54,31,4,4,outline);R(70,31,4,4,outline);
 R(54,31,1,1,'#fff');R(70,31,1,1,'#fff');
 P([[62,30],[65,30],[66,38],[62,40],[59,38],[61,36]],sk[1]);R(62,32,2,5,sk[3]);R(59,38,7,2,sk[0]);
 R(55,36,4,2,sk[1]);R(69,36,4,2,sk[1]);
 if(c.eyeBlack){R(50,36,9,3,outline);R(69,36,9,3,outline);}
 R(59,43,10,2,sk[0]);R(61,46,6,1,sk[3]);
 // Beard layers with distinct silhouettes.
 if(c.facialHair==='stubble'){for(let y=41;y<48;y+=2)for(let x=51+(y%3);x<77;x+=4)if(x<58||x>69||y>45)R(x,y,1,1,beard);}
 if(['mustache','goatee','short-beard','full-beard'].includes(c.facialHair)){P([[56,40],[62,39],[64,40],[66,39],[72,40],[72,42],[66,41],[64,42],[62,41],[56,42]],beard);}
 if(c.facialHair==='goatee'){P([[57,45],[60,46],[68,46],[71,45],[70,49],[58,49]],beard);}
 if(c.facialHair==='short-beard'||c.facialHair==='full-beard'){P([[47,35],[50,37],[53,42],[57,45],[62,47],[67,47],[72,45],[75,42],[78,37],[81,35],[81,43],[76,49],[70,c.facialHair==='full-beard'?54:51],[58,c.facialHair==='full-beard'?54:51],[52,49],[47,43]],beard);R(60,48,8,2,shade(beard,25));R(59,43,10,2,sk[0]);}
 if(c.headband!=='none'){let e=EQUIPMENT_COLORS[c.headbandColor];P([[44,21],[50,19],[78,19],[84,21],[84,27],[78,25],[50,25],[44,27]],outline);P([[45,22],[50,21],[78,21],[83,22],[83,25],[78,24],[50,24],[45,25]],e);R(50,21,28,1,shade(e,35));}
 }
 // Jewellery: neck chains individually stacked; each link has shadow, metal and gemstone glint.
 const chainStyles=[c.necklace,c.necklace2,c.necklace3].filter(s=>s!=='none');
 // Each necklace is a distinct strand, with darker settings and large white facets.
 chainStyles.forEach((style,i)=>{
  const gold=style.includes('gold')||style==='rope',diamond=style==='diamond'||style.includes('tennis'),dark=gold?'#624318':'#38495c',metal=gold?'#d9a43c':'#aac1d3',shine=gold?'#fff3b5':'#faffff',span=13+i*4,depth=5+i*4.1,start=50+i*1.2,pts=[];
  for(let x=-span;x<=span;x++)pts.push([64+x,Math.round(start+depth*(1-(x/span)**2))]);
  for(const [x,y] of pts)R(x-1,y-1,3,4,dark);
  for(const [x,y] of pts)R(x,y,1,2,metal);
  for(let n=0;n<pts.length;n+=3){const [x,y]=pts[n];R(x,y,2,2,shine);if(diamond){R(x+1,y-1,1,1,'#fff');R(x+1,y+1,1,1,gold?'#e5c775':'#8fc8e4')}else if(style.includes('cuban'))R(x+1,y+1,1,1,dark)}
 });
 if(c.pendant!=='none'&&chainStyles.length){const i=chainStyles.length-1,yy=Math.round(50+i*1.2+5+i*4.1)+3;R(62,yy-2,4,3,'#b8ccd7');
  if(c.pendant==='cross'){R(62,yy,4,9,outline);R(59,yy+2,10,4,outline);R(63,yy+1,2,7,'#fff');R(60,yy+3,8,2,'#dce7ea');}
  else if(c.pendant==='number'){R(57,yy,14,7,'#5a6c7b');numeral(ctx,c.number,64,yy,0.5,'#fff');}
  else if(c.pendant==='medallion'){P([[59,yy],[69,yy],[72,yy+3],[69,yy+7],[59,yy+7],[56,yy+3]],'#77501f');P([[60,yy+1],[68,yy+1],[70,yy+3],[68,yy+6],[60,yy+6],[58,yy+3]],'#e9b94e');R(62,yy+2,4,3,'#fff4ae');}
  else{P([[64,yy],[70,yy+4],[64,yy+9],[58,yy+4]],'#31465b');P([[64,yy+1],[68,yy+4],[64,yy+7],[60,yy+4]],'#c9eaff');R(63,yy+2,2,2,'#fff');R(65,yy+5,1,2,'#789fbc');}
 }
 if(!helmetOn)for(const side of ['left','right']){
  let jewel=c[side+'Earring'];
  if(jewel==='legacy')jewel=c.earrings==='diamond-pair'||c.earrings==='diamond-'+side?'round':'none';
  const x=side==='right'?43:85,y=38;
  if(jewel==='round'||jewel==='princess'){
   // Cut the round setting corners away so the lobe shows through.
   const bevel=jewel==='round'?2:0;
   R(x-3+bevel,y-3,6-2*bevel,6,'#96b2c3');
   R(x-3,y-3+bevel,6,6-2*bevel,'#96b2c3');
   R(x-2,y-2,4,4,'#e9fdff');R(x-1,y-2,2,2,'#fff');
   R(x-1,y+1,2,1,'#c4e1f1');
  }else if(jewel==='hoop'){
   R(x-3,y-1,2,6,'#dce6ee');R(x+1,y-1,2,6,'#abc2d1');
   R(x-2,y+5,4,2,'#eaf5ff');R(x-2,y-1,4,1,'#fff');
  }else if(jewel==='cross'){
   R(x-1,y-1,3,11,'#eaf5ff');R(x-4,y+3,9,3,'#eaf5ff');R(x,y+3,1,2,'#fff');
  }
 }
 if(!helmetOn&&c.grill!=='none'){let gold=c.grill.includes('gold'),diamond=c.grill.includes('diamond'),metal=gold?'#d5a546':'#c1cbd4',light=gold?'#fff1a1':'#fcffff';R(57,41,14,6,outline);for(let row=0;row<2;row++){if(c.grillCoverage==='upper'&&row===1||c.grillCoverage==='lower'&&row===0)continue;for(let tooth=0;tooth<6;tooth++){let x=58+tooth*2;R(x,42+row*2,2,2,metal);R(x,42+row*2,1,1,diamond?light:shade(metal,25));}}}
 // Lower-leg materials use the existing straight calf/ankle/cleat pixels only.
 if(c.legSleeves!=='none'||c.sockLength!=='original'||c.sockColor!=='original'||c.cleatColor!=='original'){
  const im=ctx.getImageData(0,0,WIDTH,HEIGHT),d=im.data;
  const legColors=[sock,shade(sock,-24),shade(sock,25),'#f3f1ec','#b8c0c8','#a5aab3'],shoeColors=[cleat,'#fcfcf7','#9ba7b4',shade(sock,-8),shade(sock,8)];
  const variants=(colors)=>new Map(colors.map((v,i)=>[parseInt(v.slice(1),16),i]));
  const lm=variants(legColors),cm=variants(shoeColors),delta=[0,-24,25,0,-27,-39],sd=[0,24,-40,-8,8];
  for(let y=184;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   const i=(y*WIDTH+x)*4;if(d[i+3]!==255)continue;const source=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let target,change=0;
   const right=x<64,side=right?'right':'left',legOn=c.legSleeves==='both'||c.legSleeves===side;
   if(y>=237&&c.cleatColor!=='original'&&cm.has(source)){target=colorFor(c.cleatColor,cleat);change=sd[cm.get(source)];}
   else if(y<237&&lm.has(source)){
    const idx=lm.get(source),originalColored=idx<3;change=delta[idx];
    if(c.sockLength==='original'){if(legOn&&originalColored)target=colorFor(c.legSleeveColor,sock);else if(c.sockColor!=='original')target=colorFor(c.sockColor,sock);}
    else {const inSock=c.sockLength==='high'||c.sockLength==='crew'&&y>=207||c.sockLength==='low'&&y>=222;target=inSock?colorFor(c.sockColor,c.sockLength==='high'?sock:'#f3f1ec'):legOn?colorFor(c.legSleeveColor,sock):skin;}
   }
   if(target){const v=parseInt(shade(target,change).slice(1),16);d[i]=v>>16&255;d[i+1]=v>>8&255;d[i+2]=v&255;}
  }
  ctx.putImageData(im,0,0);
 }
}

export function renderFrontPortrait(canvasFactory,appearance,opts={}){
 const c=canvasFactory(WIDTH,HEIGHT);const ctx=c.getContext('2d');
 render(ctx,appearance,opts);
 if(opts?.helmetOn){
  // The game mesh supplies the position-specific cage, shell, tint and mouthguard.
  const {mesh,rig}=buildPlayer({...appearance,helmet:'standard'},{team:opts.team,kit:opts.kit,pose:'model_stand',portraitHead:true});
  const scale=142;
  const head=renderMesh(mesh,{width:128,height:64,anchorX:64,anchorY:32+rig.head[2]*scale,scale,yaw:0,elevation:0});
  ctx.drawImage(toCanvas(head,canvasFactory),0,0);
 }
 return c;
}
export function formatFrontPortrait(canvasFactory,front,size=88){
 const c=canvasFactory(size,size),g=c.getContext('2d');g.imageSmoothingEnabled=false;
 // Centered straight-on crop includes shoulders, both ears, neck jewellery and grill.
 g.drawImage(front,20,0,88,88,0,0,size,size);return c;
}
export function formatFrontFull(canvasFactory,front,width=128,height=256){
 if(width===128&&height===256)return front;
 const c=canvasFactory(width,height),g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(front,0,0,width,height);return c;
}
