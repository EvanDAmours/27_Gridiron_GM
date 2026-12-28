/* eslint-disable */
/* Gridiron player renderer v4.1 — original, native 128 × 256 pixel artwork (the supplied V4.1 character
   creator's renderer, kept as supplied). Gridiron GM additions, marked GGM: an ES module export, and
   optional team-uniform overrides (jerseyHex, numberHex, stripeHex, pantsHex: "#rrggbb") so the player
   wears his club's colours; with none set it draws exactly as V4.1 does. GGM: brighter diamonds (white cores,
   small four-point glints) and the canvas notes where each stone sits (canvas.gems) so a page can twinkle them. */
const WIDTH=128,HEIGHT=256;let GEMS=[];/* GGM: the stones drawn this render, [x,y] */
const SKIN_TONES={porcelain:'#f1c4a3',light:'#dba17a',medium:'#b87a51',olive:'#a6774b',brown:'#8f502e',deep:'#59331f'};
const HAIR_COLORS={black:'#211c21',darkBrown:'#3c251b',brown:'#75462b',blonde:'#d9b05b',auburn:'#a55032',gray:'#a4a5a6'};
const EQUIPMENT_COLORS={white:'#eeeef0',black:'#242530',red:'#cf3340',blue:'#147bbb',gold:'#e9b833'};
const JERSEY_COLORS={navy:'#1e3555',royal:'#245cb7',detroit:'#167eb1',red:'#b9313d',green:'#286548',purple:'#694296',orange:'#de702b',black:'#343640',white:'#e4e5e7'};
const PANTS_COLORS={white:'#e6e6e1',silver:'#b4bdc6',navy:'#243a55',black:'#343741'};
const STYLES=['shaved','buzz-cut','short-fade','crew-cut','curly-top','afro','waves','braids','dreadlocks','twists','mohawk','side-part','long'];
const FACIAL=['none','stubble','mustache','goatee','short-beard','full-beard'];
const DEFAULT_CONFIG=Object.freeze({name:'Jace Holloway',position:'WR',number:84,build:'balanced',skinTone:'brown',faceShape:'square',hairStyle:'short-fade',hairColor:'black',facialHair:'goatee',facialHairColor:'black',headband:'none',headbandColor:'white',wristbands:'both',wristbandColor:'white',necklace:'diamond',necklace2:'none',necklace3:'none',pendant:'none',earrings:'diamond-pair',leftEarring:'legacy',rightEarring:'legacy',grill:'none',grillCoverage:'full',eyeBlack:false,gloves:'white',jerseyColor:'detroit',pantsColor:'silver'});
const O='#161b25';
const opts={build:['lean','balanced','power'],faceShape:['square','oval','angular'],hairStyle:STYLES,facialHair:FACIAL,skinTone:Object.keys(SKIN_TONES),hairColor:Object.keys(HAIR_COLORS),facialHairColor:Object.keys(HAIR_COLORS),headbandColor:Object.keys(EQUIPMENT_COLORS),wristbandColor:Object.keys(EQUIPMENT_COLORS),headband:['none','on','white','black','red','blue','gold'],wristbands:['none','left','right','both'],necklace:['none','silver','diamond','tennis','cuban','gold-cuban','rope','gold-tennis'],necklace2:['none','silver','diamond','tennis','cuban','gold-cuban','rope','gold-tennis'],necklace3:['none','silver','diamond','tennis','cuban','gold-cuban','rope','gold-tennis'],pendant:['none','cross','number','diamond','medallion'],leftEarring:['legacy','none','round','princess','hoop','cross'],rightEarring:['legacy','none','round','princess','hoop','cross'],grill:['none','silver','gold','white-diamond','gold-diamond'],grillCoverage:['upper','lower','full'],earrings:['none','diamond-left','diamond-right','diamond-pair'],gloves:['none','white','black'],jerseyColor:Object.keys(JERSEY_COLORS),pantsColor:Object.keys(PANTS_COLORS)};
const HEX_KEYS=['jerseyHex','numberHex','stripeHex','pantsHex']; // GGM
function normalize(raw){const c={...DEFAULT_CONFIG,...raw};for(const k of HEX_KEYS)if(!/^#[0-9a-f]{6}$/i.test(c[k]||''))delete c[k]; for(const k in opts) if(!opts[k].includes(c[k])) c[k]=DEFAULT_CONFIG[k];c.name=String(c.name||DEFAULT_CONFIG.name).slice(0,40);c.position=String(c.position||'WR');c.number=Math.max(0,Math.min(99,parseInt(c.number,10)||0));c.eyeBlack=c.eyeBlack===true;return c;}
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
function render(ctx,raw){GEMS=[];
 const c=normalize(raw),skin=SKIN_TONES[c.skinTone],hair=HAIR_COLORS[c.hairColor],beard=HAIR_COLORS[c.facialHairColor],jersey=c.jerseyHex||JERSEY_COLORS[c.jerseyColor],pants=c.pantsHex||PANTS_COLORS[c.pantsColor],outline='#11141b';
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
 legPair([[40,155],[59,158],[57,176],[52,194],[51,211],[48,220],[35,220],[33,212],[35,199],[38,181]],sk[2]);
 legPair([[38,180],[45,180],[43,194],[39,205],[40,217],[35,218],[33,211],[35,198]],sk[1]);
 legPair([[49,188],[52,190],[50,209],[47,216],[43,216],[44,201]],sk[3]);
 legPair([[32,216],[51,216],[49,236],[45,240],[32,238],[30,231]],outline);
 legPair([[34,218],[49,218],[48,229],[45,237],[33,235],[32,230]],'#f3f1ec');
 legPair([[34,222],[49,222],[48,225],[34,225]],'#b8c0c8');
 legPair([[34,229],[47,229],[46,232],[33,232]],'#a5aab3');
 // Footwear angled away from centre, with layered leather, soles and laces.
 legPair([[32,235],[47,234],[50,239],[51,249],[48,253],[22,253],[20,249],[23,244],[29,240]],outline);
 legPair([[32,237],[45,236],[47,241],[47,248],[44,250],[23,250],[24,246],[32,242]],'#34373e');
 legPair([[33,238],[41,237],[43,240],[37,243],[27,245],[25,249],[23,249],[24,246]],'#62646b');
 legPair([[22,249],[48,248],[48,251],[23,251]],'#d9dde2');
 legPair([[33,239],[41,239],[41,241],[32,241]],'#f4f3e9');
 legPair([[29,243],[37,242],[37,244],[29,245]],'#f4f3e9');
 legPair([[25,247],[30,245],[32,247],[30,249],[24,249]],'#f4f3e9');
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
 // Arms. Separate biceps and forearms, custom skin shades and less squared-off hands.
 pair([[19,65],[37,65],[39,84],[35,101],[30,111],[29,126],[31,133],[27,150],[18,154],[11,147],[11,133],[14,120],[13,105],[15,89]],outline);
 pair([[21,69],[34,69],[36,85],[32,99],[27,111],[26,125],[27,135],[24,146],[19,150],[14,145],[14,133],[17,120],[16,105],[18,89]],sk[2]);
 pair([[19,79],[23,77],[22,94],[19,105],[19,117],[16,122],[16,104]],sk[3]);
 pair([[32,75],[35,83],[32,99],[27,109],[25,111],[24,104],[28,94]],sk[1]);
 pair([[18,109],[24,111],[25,119],[23,128],[18,130],[15,128],[17,119]],sk[1]);
 pair([[17,126],[21,125],[23,131],[21,139],[16,142],[14,137]],sk[3]);
 // wrist wraps separate from fingered glove; wearer left is image right.
 for(const side of ['right','left']){
  const Q=(pts,col)=>B(side==='right'?pts:mirror(pts),col);
  const eq=EQUIPMENT_COLORS[c.wristbandColor];
  if(c.wristbands==='both'||c.wristbands===side){Q([[13,126],[27,125],[29,128],[28,134],[13,135],[11,132]],outline);Q([[14,127],[26,127],[26,132],[13,133]],eq);Q([[14,127],[25,127],[25,129],[14,130]],shade(eq,33));}
  const g=c.gloves==='none'?skin:c.gloves==='white'?'#e9e9e4':'#2b3037';
  Q([[13,135],[27,134],[30,138],[31,145],[28,148],[25,146],[25,153],[21,157],[16,155],[12,151],[10,145],[10,139]],outline);
  Q([[14,137],[26,136],[28,139],[28,145],[26,144],[23,141],[21,144],[23,150],[21,154],[17,152],[13,148],[12,142]],g);
  Q([[13,138],[19,137],[20,141],[17,145],[16,150],[13,147],[12,142]],shade(g,27));
  Q([[21,145],[23,147],[23,152],[21,154],[19,152],[19,149]],shade(g,-40));
  Q([[15,146],[16,150],[18,152],[17,154],[15,152],[13,149]],shade(g,-43));
  Q([[24,137],[27,139],[28,144],[26,145],[24,141]],shade(g,-25));
 }
 // Neck underneath jersey, padded silhouette.
 P([[51,37],[77,37],[77,48],[84,53],[74,62],[54,62],[44,53],[51,48]],outline);
 P([[53,40],[75,40],[74,49],[81,53],[72,57],[56,57],[47,53],[54,49]],sk[1]);
 P([[56,42],[71,42],[71,50],[65,54],[57,51]],skin);
 B([[47,49],[54,53],[64,57],[74,53],[81,49],[94,50],[104,56],[110,66],[112,76],[106,84],[95,87],[91,104],[92,114],[86,120],[42,120],[36,114],[37,104],[33,87],[22,84],[16,76],[18,66],[24,56],[34,50]],outline);
 B([[47,51],[54,55],[64,60],[74,55],[81,51],[93,52],[102,58],[108,67],[109,75],[104,81],[94,84],[89,103],[89,113],[84,117],[44,117],[39,112],[40,103],[34,84],[24,81],[19,75],[20,67],[26,58],[35,52]],j[2]);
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
 const ink=c.numberHex||(c.jerseyColor==='white'?'#243148':'#f8f6ec');numeral(ctx,c.number,64,73,3,ink);numeral(ctx,c.number,Math.round(64-32*(1+b)),59,1,ink);numeral(ctx,c.number,Math.round(64+32*(1+b)),59,1,ink);
 // Head with anatomically stepped cheekbones, neck shadow, face shapes.
 const jaw=c.faceShape==='oval'?3:c.faceShape==='angular'?1:0;
 P([[47,11],[80,11],[84,18],[84,27],[89,29],[89,38],[84,42],[80-jaw,47],[72,52],[57,52],[48+jaw,47],[44,42],[39,38],[39,29],[44,27],[44,18]],outline);
 P([[49,13],[78,13],[82,19],[82,30],[86,30],[86,37],[81,40],[78-jaw,46],[71,49],[57,49],[50+jaw,45],[47,40],[42,37],[42,30],[46,30],[46,19]],skin);
 P([[47,21],[51,19],[53,21],[51,27],[51,36],[55,42],[55,46],[51,44],[48,39],[46,34]],sk[3]);
 P([[77,18],[81,21],[81,33],[78,40],[76-jaw,45],[70,48],[64,49],[64,46],[70,44],[74,37],[76,29]],sk[1]);
 P([[42,31],[46,31],[46,36],[44,37],[42,35]],sk[1]);P([[82,31],[86,31],[86,35],[84,37],[82,36]],sk[1]);
 R(43,31,2,2,sk[3]);R(83,31,2,3,sk[0]);
 // Hair styles, each drawn directly on the native grid.
 const cap=()=>{P([[43,27],[43,15],[47,9],[53,6],[75,6],[82,9],[85,15],[85,27],[81,29],[79,20],[49,20],[47,29]],outline);P([[45,25],[45,16],[49,11],[54,8],[74,8],[80,11],[83,16],[83,25],[80,26],[78,18],[50,18],[48,26]],h[1]);};
 const locks=(mode)=>{let dread=mode==='dreadlocks',tw=mode==='twists';for(let i=0;i<7;i++){let x=46+i*5,y=5+((i+1)%3)*2;P([[x-2,y+3],[x,y],[x+4,y],[x+6,y+4],[x+5,21+i%2*3],[x+2,25],[x-1,21]],outline);P([[x,y+3],[x+3,y+2],[x+4,y+5],[x+3,20],[x+1,22],[x,19]],h[1]);R(x+1,y+4,2,10,h[2]);if(tw){R(x,y+6,3,2,h[3]);R(x+1,y+12,3,2,h[0]);}if(dread){R(x+2,18,3,9,h[1]);R(x+2,20,1,4,h[2]);}}};
 if(c.hairStyle==='shaved'){P([[48,16],[54,12],[74,12],[80,16],[79,19],[72,16],[56,16],[49,19]],sk[1]);}
 else if(c.hairStyle==='braids'||c.hairStyle==='dreadlocks'||c.hairStyle==='twists'){
 cap();if(c.hairStyle==='braids'){P([[47,15],[52,9],[58,7],[70,7],[76,9],[81,15],[80,23],[48,23]],skin);for(let i=0;i<6;i++){let x=46+i*6,y=5+Math.abs(i-2)*2;P([[x-2,y+5],[x,y],[x+3,y],[x+5,y+4],[x+4,19],[x+2,23],[x,20],[x,12]],outline);R(x+1,y+3,2,9,h[1]);R(x+1,y+5,1,3,h[2]);R(x+2,y+10,1,4,h[2]);}}else locks(c.hairStyle);
 if(c.hairStyle!=='braids'){for(let side of [-1,1]){let x=side<0?40:83;for(let i=0;i<3;i++){let a=x+(side<0?-i:i)*2;R(a,18+i*3,5,23+i*3,outline);R(a+1,19+i*3,3,21+i*3,h[1]);R(a+1,21+i*3,1,12,h[2]);}}}
 }else if(c.hairStyle==='afro'||c.hairStyle==='curly-top'){
 let a=c.hairStyle==='afro';P([[40,24],[39,15],[42,8],[46,5],[50,3],[54,4],[58,1],[65,3],[70,1],[76,5],[81,4],[85,8],[89,15],[88,24],[83,27],[80,21],[48,21],[45,27]],outline);P([[42,16],[45,9],[51,7],[57,5],[64,5],[71,5],[77,7],[83,9],[86,16],[85,23],[80,22],[78,18],[50,18],[46,23],[42,23]],h[1]);for(let y=7;y<18;y+=4)for(let x=46+(y%3);x<82;x+=5){R(x,y,3,2,h[2]);R(x+1,y+2,2,1,h[0]);}if(a){R(42,16,4,10,h[1]);R(82,16,4,10,h[1]);}
 }else if(c.hairStyle==='mohawk'){P([[55,19],[56,9],[59,2],[64,0],[69,2],[73,10],[73,19],[78,21],[79,24],[48,24],[48,20]],outline);P([[58,15],[59,7],[64,2],[68,4],[71,11],[71,19],[58,19]],h[1]);R(60,7,2,10,h[2]);}
 else if(c.hairStyle==='long'){cap();P([[43,18],[47,16],[50,22],[49,43],[45,53],[40,53],[39,38]],outline);P([[85,18],[81,16],[78,22],[79,43],[83,53],[88,53],[89,38]],outline);P([[43,21],[47,20],[47,43],[43,50],[41,49],[43,37]],h[1]);P([[85,21],[81,20],[81,43],[85,50],[87,49],[85,37]],h[1]);R(44,24,1,20,h[2]);R(84,24,1,20,h[2]);}
 else {cap();if(c.hairStyle==='buzz-cut'||c.hairStyle==='waves'){P([[47,15],[52,11],[75,11],[81,15],[80,19],[48,19]],h[1]);for(let y=12;y<19;y+=2)for(let x=50+y%3;x<79;x+=4)R(x,y,2,1,c.hairStyle==='waves'?h[2]:h[0]);}
 else if(c.hairStyle==='crew-cut'){P([[49,9],[52,5],[75,5],[80,9],[79,14],[49,14]],h[1]);R(54,7,20,2,h[2]);}
 else if(c.hairStyle==='side-part'){P([[48,12],[53,7],[74,8],[80,12],[78,16],[54,16]],h[1]);R(55,9,2,9,sk[1]);R(59,10,17,2,h[2]);}
 else {R(52,10,22,3,h[2]);R(46,20,3,6,sk[1]);R(79,20,3,6,sk[1]);}}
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
 // Jewellery: neck chains individually stacked; each link has shadow, metal and gemstone glint.
 const glint=(x,y,arm=1)=>{R(x,y,1,1,'#fff');for(let k=1;k<=arm;k++){R(x-k,y,1,1,k===arm?'#d8f6ff':'#fff');R(x+k,y,1,1,k===arm?'#d8f6ff':'#fff');R(x,y-k,1,1,k===arm?'#d8f6ff':'#fff');R(x,y+k,1,1,k===arm?'#d8f6ff':'#fff');}};/* GGM */
 const chainStyles=[c.necklace,c.necklace2,c.necklace3];
 chainStyles.forEach((style,i)=>{if(style==='none')return;let gold=style.includes('gold')||style==='rope',dark=gold?'#79581f':'#66747e',metal=gold?'#d5a845':'#c5d0d7',shine=gold?'#fff1b1':'#faffff';let span=13+i*3,depth=5+i*4;for(let t=-span;t<=span;t+=2){let x=64+t,y=49+i+Math.round(depth*(1-(t/span)**2));let thick=style.includes('cuban')?4:style==='rope'?3:style==='diamond'?3:2;R(x-1,y-1,4,thick+2,dark);R(x,y,3,thick,metal);if(style==='tennis'||style==='gold-tennis'||style==='diamond'){R(x+1,y,1,2,shine);R(x+1,y,1,1,'#fff');if(style==='diamond')R(x+2,y+1,1,1,'#e6faff');if((t+span)%6===0)GEMS.push([x+1,y+1]);if(style==='diamond'&&(t+span)%8===0)glint(x+1,y-1);}else if(style.includes('cuban')){R(x,y,2,1,shine);R(x+1,y+2,1,1,dark);}else if(t%4===0)R(x,y,1,1,shine);}});
 if(c.pendant!=='none'){let yy=66;R(61,yy-2,6,3,'#9da7af');if(c.pendant==='cross'){R(62,yy,4,9,outline);R(59,yy+2,10,4,outline);R(63,yy+1,2,7,'#fff');R(60,yy+3,8,2,'#dce7ea');}else if(c.pendant==='number'){R(57,yy,14,7,'#929da7');numeral(ctx,c.number,64,yy,0.5,'#fff');}else if(c.pendant==='medallion'){P([[59,yy],[69,yy],[72,yy+3],[69,yy+7],[59,yy+7],[56,yy+3]],'#c7a14c');R(62,yy+2,4,3,'#fff4ae');}else{P([[64,yy],[70,yy+3],[64,yy+8],[58,yy+3]],'#738c9d');P([[64,yy+1],[68,yy+3],[64,yy+6],[60,yy+3]],'#d9f4ff');R(63,yy+2,2,2,'#fff');glint(66,yy+2);GEMS.push([64,yy+3]);}}
 for(const side of ['left','right']){let style=c[side+'Earring'];if(style==='legacy')style=c.earrings==='diamond-pair'||c.earrings==='diamond-'+side?'round':'none';let x=side==='right'?43:85;let y=38;if(style==='none')continue;R(x-3,y-2,6,6,outline);if(style==='round'){P([[x,y-2],[x+3,y+1],[x,y+4],[x-3,y+1]],'#d4edf7');R(x-1,y,2,2,'#fff');R(x-2,y-1,1,1,'#fff');GEMS.push([x,y+1]);}if(style==='princess'){R(x-3,y-2,6,6,'#a0bbc9');R(x-2,y-1,4,4,'#e9fdff');R(x-1,y,2,2,'#fff');R(x+1,y-1,1,1,'#fff');GEMS.push([x,y+1]);}if(style==='hoop'){R(x-3,y-1,6,8,'#dce6ee');R(x-1,y+1,2,4,outline);}if(style==='cross'){R(x-1,y-1,3,11,'#eaf5ff');R(x-4,y+3,9,3,'#eaf5ff');R(x,y+3,1,2,'#fff');GEMS.push([x,y+4]);}}
 if(c.grill!=='none'){let gold=c.grill.includes('gold'),diamond=c.grill.includes('diamond'),metal=gold?'#d5a546':'#c1cbd4',light=gold?'#fff1a1':'#fcffff';R(57,41,14,6,outline);for(let row=0;row<2;row++){if(c.grillCoverage==='upper'&&row===1||c.grillCoverage==='lower'&&row===0)continue;for(let tooth=0;tooth<6;tooth++){let x=58+tooth*2;R(x,42+row*2,2,2,metal);R(x,42+row*2,1,1,diamond?light:shade(metal,25));if(diamond){R(x+1,43+row*2,1,1,'#fff');if(tooth%2===0)GEMS.push([x+1,43+row*2]);}}}}
}
function createCanvas(raw,scale=1){scale=Math.max(1,Math.min(8,Math.trunc(scale)||1));const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;render(canvas.getContext('2d'),raw);canvas.gems=GEMS.slice();if(scale===1)return canvas;const out=document.createElement('canvas');out.width=WIDTH*scale;out.height=HEIGHT*scale;let ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,0,0,out.width,out.height);out.gems=canvas.gems;return out;}
function draw(ctx,raw,options={}){const canvas=createCanvas(raw);ctx.save();ctx.imageSmoothingEnabled=false;let scale=Number(options.scale)||1;ctx.drawImage(canvas,options.x||0,options.y||0,WIDTH*scale,HEIGHT*scale);ctx.restore();}
function createPortrait(raw,scale=1){scale=Math.max(1,Math.trunc(scale)||1);const src=createCanvas(raw),out=document.createElement('canvas');out.width=88*scale;out.height=88*scale;let ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,20,0,88,88,0,0,out.width,out.height);out.gems=src.gems.map(([x,y])=>[x-20,y]).filter(([x,y])=>x>=0&&x<88&&y<88);return out;}
export const PlayerSpriteRenderer=Object.freeze({WIDTH,HEIGHT,DEFAULT_CONFIG,normalize,draw,createCanvas,createPortrait,options:opts,palettes:{SKIN_TONES,HAIR_COLORS,EQUIPMENT_COLORS,JERSEY_COLORS,PANTS_COLORS}});
export default PlayerSpriteRenderer;
