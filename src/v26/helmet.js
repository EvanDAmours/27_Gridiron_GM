import {clubMark} from './clubMarks.js';
// V19: an anatomically sized, open-face football helmet, made of shaped
// shell geometry, padded opening edge, anchored mask, hardware and chinstrap.
// Head-local shell coordinates follow the independent skull orientation.
import {add,sub,mul,norm,cross,dot} from './rig.js';
import {material,tube,ellipsoid} from './raster.js';
import {SHELLS} from './equipmentProfiles.js';
import {digitsPixels} from './pixels.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const sp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
// The original NYG-inspired white lowercase monogram is a tiny authored
// raster decal. Both sides use the same local texture, not a mirrored bitmap.
const NY=['011100000000','110110110011','110011110011','110011110011','110011011110','110011001100','000000001100','000000011000','000001110000'];
// Curved shell grooves follow the front flex panel rather than a printed
// rectangle. Each vent is a recessed, oblique slot with rounded ends.
function shellDetail(x,y,z,profile){
 const a=Math.abs(x),front=y>.032;
 const w=.041+.024*smooth((z-.115)/.046)-.012*smooth((z-.166)/.022);
 const low=.106+.018*smooth((a-.034)/.025);
 const inZone=front&&z>.098&&z<.192&&a<.095;
 const groove=inZone?Math.min(z>=low?Math.abs(a-w):1,a<=w?Math.abs(z-low):1):1;
 const panel=inZone&&a<w&&z>low?smooth((w-a)/.016)*smooth((z-low)/.014):0;
 const slot=(cy,cz,ry,rz,tilt)=>{
   const yy=y-cy,zz=z-cz-tilt*yy;
   return Math.exp(-((yy/ry)**4+(zz/rz)**4));
 };
 let v=0;
 if(a>.067&&a<profile.rx*.99){
  v=Math.max(slot(.064,.132,.026,.008,-.46),slot(-.058,.141,.028,.008,.34));
  v*=smooth((a-.067)/.023);
 }
 if(a>profile.rx*.86&&z<.025&&z>-.046)v=Math.max(v,slot(-.041,-.009,.021,.011,.4));
 return {groove,panel,vent:v};
}
export function helmetShell(mesh,{H,Xh,Fh,Zh,shell,stripe,lining,team,decal=true,profile=SHELLS.speed,number=0}){
 const n=80,rings=30;
 const local=(t,j)=>{
  const cs=Math.cos(t),sn=Math.sin(t);
  // An open front rises to a deep brow above the sight line; side lobes
  // cover the ears and a shortened rear edge sits clear of the shoulder pads.
  const front=smooth((sn-.12)/.70),back=smooth((-sn-.35)/.58);
  const end=profile.side-profile.opening*front-profile.rear*back,phi=.00001+(end-.00001)*j/rings;
  const s=Math.sin(phi),lip=smooth((j/rings-.82)/.18);
  // Shaped crown, slight forehead ledge and cheek taper. The silhouette
  // differs along the sagittal curve, not just in overall radius.
  let z=.022+profile.rz*sp(Math.cos(phi),profile.crown);
  z+=.004*front*lip-.002*back*lip+.002*Math.cos(2*t)*Math.sin(phi)**2;
  // Slightly flattened temples; a proper contour instead of a round bubble.
  let x=profile.rx*sp(cs,profile.temple)*s*(1-.035*Math.max(0,-Math.cos(phi)));
  let y=-.010+(profile.ry+.009*Math.max(0,sn))*sp(sn,.96)*s;
  x*=1+.030*Math.sin(phi)*Math.max(0,-sn)-.010*front*lip;
  y+=.016*front*lip-.004*back*lip;
  const contour=Math.exp(-(((Math.abs(x)-.087)/.028)**2))*Math.exp(-(((y+.043)/.087)**2));
  z+=.0025*contour*Math.max(0,Math.cos(phi));
  // Raised front crown panel, recessed channels and lateral ventilation.
  // The small shifts are shell geometry; mapped grooves provide legibility
  // at true sprite scale without increasing the silhouette thickness.
  const g=shellDetail(x,y,z,profile);
  if(g.panel)z+=.0025*g.panel;
  if(g.vent) {z-=.0018*g.vent; y-=.0009*g.vent;}
  return [x,y,z];
 };
 const wing=['000000001111','000000111110','000011111100','001111111000','111111110000','111011100000','110110000000','101100000000','110000000000'];
 const silver=material('#e2e5e6','number'),navy=material('#041e42','number'),gold=material('#ffbd30','number');
 const star=['000010000','000010000','000111000','111111111','011111110','001111100','001101100','011000110','010000010'];
 const W=['110000011','110010011','110010011','011111110','011111110','011101110','001000100'];
 // Compact shell-local markings, based on the existing card uniforms.
 const horseshoe=['1100011','1100011','1100011','1100011','1100011','0110110','0011100'];
 const horn=['100000001','110000011','011000110','001101100','001111100','000111000','000010000'];
 const jag=['000111100','001111110','011111111','111011010','111111100','001111000','000011100'];
 const titans=['000111000','001111100','111111110','011111111','001111110','001111100','000111000'];
 const teamBlue=material('#1257ad','number'),teamRed=material('#d61d39','number'),teamGold=material('#d9a33f','number'),teamTeal=material('#147a86','number'),teamSky=material('#4b92db','number');
 const mark=material('#f7f8f4','number'),vent=material('#101b28','helmet-vent');
 const seam={...shell,c:shell.c.map(v=>Math.round(v*.48))},stripeSeam={...stripe,c:stripe.c.map(v=>Math.round(v*.52))};
 const rimLight={...shell,c:shell.c.map(v=>Math.min(255,Math.round(v*1.11+3)))};
 const helmetDigits=digitsPixels(number,[0,0,20,16]),digitSet=new Set(helmetDigits.map(([x,y])=>x+','+y));
 const accents=new Map();
 const paint={...shell,tex:(x,y,z,scale)=>{
  const g=shellDetail(x,y,z,profile);
  // White roster number on the lower front of the centre stripe.
  if(scale>=72&&team==='NYG'&&y>.079&&z>.112&&z<.153&&Math.abs(x)<.022&&
    digitSet.has(Math.floor((x+.022)/.044*20)+','+Math.floor((.153-z)/.041*16)))return mark;
  if(g.groove<.0025&&y>0)return Math.abs(x)<.014?stripeSeam:seam;
  if(g.vent>.46)return vent;
  if(g.vent>.17&&z>.075)return seam;
  if(Math.abs(x)<.014)return stripe;
  if(decal&&Math.abs(x)>.104&&z>-.005&&z<.119&&y>-.131&&y<.034){const hex=clubMark(team,11*Math.floor((.119-z)/.124*9)+Math.floor((x>0?.034-y:y+.131)/.165*11));if(hex){if(!accents.has(hex))accents.set(hex,material(hex,'number'));return accents.get(hex)}}
  if(decal&&['HOU','IND','JAX','TEN'].includes(team)&&Math.abs(x)>profile.rx*.72&&z>-.001&&z<.105&&y>-.125&&y<.025){
   const pattern=team==='HOU'?horn:team==='IND'?horseshoe:team==='JAX'?jag:titans;
   const col=Math.floor((x>0?(.025-y):(y+.125))/.15*pattern[0].length),row=Math.floor((.105-z)/.106*pattern.length);
   if(pattern[row]?.[col]==='1'){
    if(team==='IND')return teamBlue;
    if(team==='HOU')return col<4?teamRed:mark;
    if(team==='JAX')return row===4&&col>4?teamTeal:teamGold;
    return (row===2&&col>=2&&col<=6)||(col===4&&row>=2&&row<=5)?teamRed:teamSky;
   }
  }
  if(decal&&['DAL','WAS'].includes(team)&&Math.abs(x)>profile.rx*.75&&z>-.004&&z<.104&&y>-.12&&y<.016){const col=Math.floor((.016-y)/.136*9),row=Math.floor((.104-z)/.108*(team==='DAL'?9:7));if((team==='DAL'?star:W)[row]?.[col]==='1')return team==='DAL'?navy:gold;}
  if(decal&&team==='PHI'&&Math.abs(x)>profile.rx*.69&&z>.008&&z<.125&&y>-.14&&y<.035){const col=Math.floor((.035-y)/.175*12),row=Math.floor((.125-z)/.117*9);if(wing[row]?.[col]==='1')return silver;}
  if(decal&&team==='NYG'&&Math.abs(x)>profile.rx*.76&&z>.003&&z<.106&&y>-.133&&y<.001){
   const col=Math.floor((x>0?(.001-y):(y+.133))/.134*12),row=Math.floor((.106-z)/.103*9);
   if(NY[row]?.[col]==='1')return mark;
  }
  if(scale>=105&&g.groove<.0042&&y>0)return rimLight;
  return shell;
 }};
 const row=(j)=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n,q=local(a,j);return {p:H(...q),uv:q};});
 const rows=Array.from({length:rings+1},(_,j)=>row(j));
 const verts=rows.map((row,j)=>row.map((v,i)=>{
  const axis=sub(rows[Math.min(rings,j+1)][i].p,rows[Math.max(0,j-1)][i].p),tangent=sub(row[(i+1)%n].p,row[(i+n-1)%n].p);
  const a=norm(cross(axis,tangent)),radial=sub(v.p,H(0,-.01,.023));return {...v,n:dot(a,radial)>0?a:mul(a,-1)};
 }));
 for(let j=1;j<=rings;j++)for(let i=0;i<n;i++){let k=(i+1)%n;mesh.quad(verts[j-1][i],verts[j][i],verts[j][k],verts[j-1][k],paint)}
 // Follow the exact contoured opening. The rim is recessed slightly so it
 // reads as a narrow dark gasket, not a bulky ring surrounding the skull.
 const edge=rows[rings].map(v=>v.p);
 sweep(mesh,[...edge,edge[0]],.0036,lining,8);
 // Hardware and ear apertures reside on the proper lateral shells.
 for(const s of [-1,1]){
  ellipsoid(mesh,H(s*(profile.rx-.012),-.002,-.036),Xh,Fh,Zh,.014,.030,.033,shell,22,14);
  ellipsoid(mesh,H(s*(profile.rx+.000),-.012,-.025),Xh,Fh,Zh,.0026,.015,.013,lining,18,12);
  ellipsoid(mesh,H(s*(profile.rx+.002),-.012,-.025),Xh,Fh,Zh,.0018,.009,.007,vent,14,8);
 }
 // Small rear bumper snugs under the shell, away from the neckline.
 sweep(mesh,[H(-.052,-profile.ry+.025,-.066),H(-.028,-profile.ry+.020,-.069),H(0,-profile.ry+.016,-.069),H(.028,-profile.ry+.020,-.069),H(.052,-profile.ry+.025,-.066)],.0055,material('#d4dce0','badge'),8);
 return {shellRows:rings+1,shellSegments:n,profile:profile.id,width:2*profile.rx,depth:2*profile.ry+.009,height:2*profile.rz};
}
// Parallel-transported tube: adjacent segments share their ring vertices.
// This eliminates the separate cylinder caps and bright square joints that
// made the previous cage look like thick, stacked metal strips.
function sweep(mesh,pts,r,mat,n=8){
 let frames=[],X;
 for(let i=0;i<pts.length;i++){
  const T=norm(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
  if(!X){const ref=Math.abs(T[2])>.92?[0,1,0]:[0,0,1];X=norm(cross(T,ref))}
  else X=norm(sub(X,mul(T,dot(X,T))));
  if(Math.hypot(...X)<.01)X=norm(cross(T,[0,1,0]));
  const Y=norm(cross(T,X));
  frames.push(Array.from({length:n},(_,j)=>{let q=2*Math.PI*j/n,N=add(mul(X,Math.cos(q)),mul(Y,Math.sin(q)));return {p:add(pts[i],mul(N,r)),n:N}}));
 }
 for(let i=1;i<frames.length;i++)for(let j=0;j<n;j++){let k=(j+1)%n;mesh.quad(frames[i-1][j],frames[i][j],frames[i][k],frames[i-1][k],mat)}
}
const curve=(fn,n=18)=>Array.from({length:n+1},(_,i)=>fn(i/n));
export function helmetCage(mesh,{H,Xh,Fh,Zh,mask,shell,lining,style='skill',profile=SHELLS.speed}){
 const headMap=H;H=(x,y,z)=>headMap(x*profile.rx/.152,y*(.97+.03*(profile.ry-.164)/.010),z);
 const clip=material('#768695','metal'),screw=material('#d1d8dd','metal'),bumper=material('#e7e9e8','badge'),strap=material('#e4e5e2','white'),dark=material('#202a34','helmet-vent');
 const pad=material('#232b33','helmet-padding'),cup=material('#e7e8e4','helmet-padding'),cupEdge=material('#a9b1b5','helmet-padding');
 // Low-profile forehead bumper and gasket, just above the upper cage rail.
 const arc=(half,z,y,sideY,r,mat,bend=0)=>sweep(mesh,curve(t=>{
   const a=(t-.5)*Math.PI;
   return H(half*Math.sin(a),sideY+(y-sideY)*Math.cos(a),z+bend*Math.sin(a)**2);
 },28),r,mat,10);
 arc(.107,.076,.160,.101,.006,pad,-.007);
 // Molded white front bumper with tapered corners. Sits above the cage;
 // the helmet number is a separate shell-mapped decal.
 const bump=(u,v)=>{let x=u*(.040+.004*Math.sin(v*Math.PI)),z=.075+.017*v+.002*(1-u*u);return H(x,.189-.010*u*u-.002*v,z)};
 for(let i=0;i<16;i++)for(let j=0;j<3;j++){
  const u=i/8-1,v=j/3;let vv=(u,v)=>({p:bump(u,v),n:Fh});
  mesh.quad(vv(u,v),vv(u+.125,v),vv(u+.125,v+1/3),vv(u,v+1/3),bumper);
 }
 // The real cage has an upper structural rail just below the shell lip,
 // a mid rail across the lower lens, and a lower chin guard. The QB and
 // skill cages leave the eyes unobstructed; the trench cage adds crossbars.
 arc(.148,.066,.188,.064,.0052,mask,-.014);
 arc(.148,-.012,.200,.059,.0054,mask,.020);
 arc(.143,-.062,.200,.049,.0051,mask,.013);
 if(style==='trench')arc(.145,-.037,.203,.058,.0047,mask,.014);
 arc(.123,-.111,.161,.037,.0053,mask,.040);
 for(const s of [-1,1]){
  // Top mount slopes to a second anchor down beside the lower ear.
  sweep(mesh,[H(s*.147,.054,.053),H(s*.150,.044,.027),H(s*.148,.043,-.011),H(s*.144,.056,-.049),H(s*.122,.083,-.082)],.0051,mask,10);
  // Cheek cage: a clean diagonal branches below the eye opening.
  sweep(mesh,[H(s*.144,.065,.008),H(s*.130,.105,-.011),H(s*.108,.145,-.035),H(s*.084,.177,-.063),H(s*.058,.177,-.102)],.0050,mask,10);
  if(style!=='qb')sweep(mesh,[H(s*.112,.140,.056),H(s*.092,.166,.032),H(s*.091,.178,-.012),H(s*.080,.185,-.062)],.0048,mask,9);
  if(style==='trench')sweep(mesh,[H(s*.045,.183,.062),H(s*.042,.192,-.010),H(s*.040,.199,-.038),H(s*.037,.197,-.064)],.0046,mask,9);
  // Distinct upper and lower mounting plates, metallic screw heads and
  // black fastener slots. They follow the curved lateral shell.
  for(const [yy,zz,rx] of [[.056,.050,.008],[.050,-.049,.007]]){
   ellipsoid(mesh,H(s*.151,yy,zz),Xh,Fh,Zh,rx,.018,.016,clip,18,12);
   ellipsoid(mesh,H(s*.158,yy,zz),Xh,Fh,Zh,.0032,.007,.007,screw,12,10);
   sweep(mesh,[H(s*.161,yy-.004,zz),H(s*.161,yy+.004,zz)],.0013,dark,6);
  }
  ellipsoid(mesh,H(s*.113,.040,-.064),Xh,Fh,Zh,.025,.031,.038,pad,20,12);
  // Four-point strap attachment: upper short white webbing, lower longer
  // straps join the molded cup on the front of the chin. Flat ribbons
  // rather than pencil-thin cylinders.
  const ribbon=(pts,w)=>{for(let i=1;i<pts.length;i++){
   const [a,b]=[pts[i-1],pts[i]],A=H(...a),B=H(...b),T=norm(sub(B,A)),W=norm(cross(T,Xh)),n=norm(cross(T,W));
   mesh.quad({p:add(A,mul(W,w)),n},{p:add(B,mul(W,w)),n},{p:add(B,mul(W,-w)),n},{p:add(A,mul(W,-w)),n},strap);
  }};
  ribbon([[s*.145,.038,-.006],[s*.141,.050,-.038],[s*.112,.068,-.070],[s*.064,.109,-.100]],.0075);
  ribbon([[s*.141,-.018,-.040],[s*.132,.032,-.071],[s*.090,.085,-.105],[s*.057,.136,-.105]],.008);
  ellipsoid(mesh,H(s*.147,.030,-.028),Xh,Fh,Zh,.004,.009,.009,clip,10,8);
 }
 // Molded, broad white chin cup. A separate recessed pad and shallow
 // scalloped lip sit over the jaw, not across the mouth. It remains behind
 // the cage and projects only slightly past the face.
 ellipsoid(mesh,H(0,.123,-.102),Xh,Fh,Zh,.061,.025,.026,cupEdge,24,16);
 // A shallow, rounded-rectangular face plate rather than an oval button.
 // Its tapered side wings wrap behind the facemask toward the strap.
 const cupPoint=(u,v)=>{
   let a=Math.abs(u),x=u*(.058-.009*Math.abs(v)**3),
       y=.160-.034*a*a-.006*v*v,
       z=-.101+v*(.023-.009*a**5)+.004*a*a;
   return H(x,y,z);
 };
 const cv=(u,v)=>{const p=cupPoint(u,v),dh=sub(cupPoint(Math.min(1,u+.001),v),cupPoint(Math.max(-1,u-.001),v)),
 dv=sub(cupPoint(u,Math.min(1,v+.001)),cupPoint(u,Math.max(-1,v-.001)));let n=norm(cross(dv,dh));if(dot(n,Fh)<0)n=mul(n,-1);return {p,n}};
 for(let i=0;i<28;i++)for(let j=0;j<10;j++){
  let u=i/14-1,v=j/5-1;mesh.quad(cv(u,v),cv(u+1/14,v),cv(u+1/14,v+.2),cv(u,v+.2),cup);
 }
 sweep(mesh,curve(t=>cupPoint(t*2-1,.86),20),.0025,bumper,8);
}
export const VISOR_STYLES=Object.freeze({
 clear:{color:'#c6dce8',alpha:.055,reflect:.27},
 smoke:{color:'#111922',alpha:.88,reflect:.23},
 gold:{color:'#9a672d',alpha:.82,reflect:.58},
 blue:{color:'#214a78',alpha:.78,reflect:.57},
 mirror:{color:'#677d8f',alpha:.95,reflect:.86}
});
export function visorLensPoint(u,v,profile=SHELLS.speed){
 const a=Math.abs(u),x=u*.134*profile.rx/.152;
 const y=(.180-.084*a**2.14-.002*(1-v))*(.97+.03*(profile.ry-.164)/.010);
 const bottom=-.014+.008*a*a+.008*smooth((a-.86)/.14);
 const top=.065-.009*a*a;
 return [x,y,bottom+(top-bottom)*v];
}
export function helmetVisor(mesh,{H,Xh,Fh,Zh,profile=SHELLS.speed,style='clear'}){
 const spec=VISOR_STYLES[style];if(!spec)return;
 const lens={...material(spec.color,'visor'),alpha:spec.alpha,reflect:spec.reflect,tag:'visor-'+style};
 // One smooth wraparound optical shield with an uninterrupted lower
 // edge. No central nose relief, scallop, or cut-out.
 const cols=40,rows=10,point=(u,v)=>H(...visorLensPoint(u,v,profile));
 const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>{
  const u=2*i/cols-1,v=j/rows,p=point(u,v),a=point(Math.max(-1,u-.001),v),b=point(Math.min(1,u+.001),v),c=point(u,Math.max(0,v-.001)),d=point(u,Math.min(1,v+.001));
  let N=norm(cross(sub(d,c),sub(b,a)));if(dot(N,Fh)<0)N=mul(N,-1);
  return {p,n:N,uv:[u,v,0]};
 }));
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)mesh.quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i],lens);
 const clip=material('#354354','helmet-padding'),screw=material('#aebdc6','metal');
 for(const u of [-.95,.95]){
  const p=point(u,.72);
  // Fasteners located behind the lateral rail; nothing across the eyes.
  ellipsoid(mesh,p,Xh,Fh,Zh,.006,.005,.011,clip,12,8);
  ellipsoid(mesh,add(p,mul(Fh,.003)),Xh,Fh,Zh,.0028,.0025,.004,screw,10,6);
 }
}
