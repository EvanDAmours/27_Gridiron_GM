import {fitBallHands,BALL_RADII,ballDistance,pushOutside} from './ballGrip.js';
import {footContactPoint} from './footRig.js';
import {V,add,sub,mul,dot,len,norm,cross,lerp,deg,rig,CLIPS,POSES} from './rig.js';
import {Mesh,material,ellipsoid,loft,tube,patch,renderMesh} from './raster.js';
import {positionPose,normalize,SKIN_TONES,HAIR_COLORS,EQUIPMENT_COLORS,earring} from './appearance.js';
import {teamKey,uniformFor} from './teamUniforms.js';
import {digitsPixels} from './pixels.js';
import {lowerBody,armSurface} from './anatomy.js';
import {sculptHand,sculptCleat} from './spriteAnatomy.js';
import {torsoMesh,chestSurface,waistScaleFor} from './torso.js';
import {equipmentFor} from './equipmentProfiles.js';
import {helmetShell,helmetCage,helmetVisor} from './helmet.js';
import {jerseyMappedMaterial} from './jerseyMapping.js';
export {CLIPS,POSES};
const WHITE='#f5f3ee',INK='#17202b';
const hex=(h,n)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(h.slice(i,i+2),16)+n)).toString(16).padStart(2,'0')).join('');
const c=(h,k)=>material(h,k);
// A console-art palette lifts club colours without whitening or recolouring skin/ball.
function vivid(h){let v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mx=Math.max(...v),mn=Math.min(...v);if(mx-mn>40&&mx<200)v=v.map(x=>Math.min(255,Math.round(x*1.17+3)));else if(mx<65)v=v.map(x=>Math.min(255,Math.round(x*1.14+8)));return '#'+v.map(x=>x.toString(16).padStart(2,'0')).join('')}
const glob=([x,y,z],a)=>add(a,[x,y,z]);
const unitX=[1,0,0],unitY=[0,1,0],unitZ=[0,0,1];
const col=(a,v,u,key)=>c(v==='team'?u[key]:EQUIPMENT_COLORS[v]||v||u[key],key==='socks'?'sock':'cloth');
const sideOn=(str,side)=>str==='both'||str===side;
function joint(mesh,p,r,mat,axisX=unitX,axisY=unitY,axisZ=unitZ,depth=r){ellipsoid(mesh,p,axisX,axisY,axisZ,r,depth,r,mat,14,8)}
function bendProfile(a,b,w,depth,mat){return [[0,w*.80,depth*.79],[.17,w,depth],[.48,w*.96,depth*.91],[.80,w*.75,depth*.73],[1,w*.61,depth*.62]]}
export function buildPlayer(appearance={},opts={}){
 const a=normalize(appearance),team=opts.team||'NYG',u=uniformFor(team,{away:opts.kit==='away'});let p=opts.rigOverride||rig(opts.pose||'stance_WR',a.build,{stridePhase:opts.stridePhase,role:positionPose(a.position).toUpperCase()});const mesh=new Mesh(),K=p.bulk,W=p.width;
 const equipment=equipmentFor(a.position,a);let helmetGeometry=null;
 if(opts.personnel)equipment.cap={id:'cloth',width:.72,depth:.76,rise:.72,follow:.85};
 if(opts.withoutBall)p={...p,ball:null};else if(p.ball)p=fitBallHands(p,a.position);
 const skin=c(a.skinHex||SKIN_TONES[a.skinTone],'skin'),faceSkin=c(a.skinHex||SKIN_TONES[a.skinTone],'face'),skinShade=c(hex(a.skinHex||SKIN_TONES[a.skinTone],-19),'skin'),dark=c(INK),jersey=c(a.jerseyHex||u.jersey,'jersey'),pants=c(a.pantsHex||u.pants,'pants'),stripe=c(a.stripeHex||u.sleeve,'stripe'),pstripe=c(a.stripeHex||u.pantsStripe,'stripe'),socks=c(a.sockHex||u.socks,'sock'),white=c(WHITE,'white'),mask=c(a.facemaskHex||u.mask,'facemask'),number=c(a.numberHex||u.number,"number"),numEdge=c(u.numberEdge||a.numberHex||u.number,"number");
 const {loc,X,F,up}=p;
 const E=(center,rx,ry,rz,m,axes=[X,F,up],seg=22,rings=14,sel=null)=>ellipsoid(mesh,center,...axes,rx,ry,rz,m,seg,rings,sel);
 // Jersey ends exactly at the pants' continuous waistband rather than
 // extending down over the groin. This is the waist/pelvis hinge.
 const waist=waistScaleFor(a.build);
 // V17: fuller anterior chest plate and anatomically tapered rib cage.
 const jerseyBody=jerseyMappedMaterial(jersey,a,u,{fieldNumbers:opts.fieldNumbers??a.fieldNumbers??'mapped',width:W,rig:p});
 const torsoTopology=torsoMesh(mesh,p,jerseyBody,waist);
 const torsoEnd=mesh.tris.length;
 const lower=lowerBody(mesh,p,{pants,stripe:pstripe,waistScale:waist,pantsStyle:u.pantsStyle,kneeProfile:equipment.knee,socksFor:(l,i)=>{
  const side=i===0?'right':'left',base=sideOn(a.legSleeves,side)?col(a,a.legSleeveColor,u,'socks'):socks,sock=a.sockColor==='original'?socks:col(a,a.sockColor,u,'socks');
  return a.sockLength==='low'?[base,base,base,a.sockColor==='original'?white:sock]:a.sockLength==='crew'?[base,base,sock,sock]:a.sockLength==='high'?[sock,sock,sock,sock]:[base,base,base,a.sockColor==='original'?white:sock];
 }});
 // Neck and collar are actual separate geometry. Collar follows neck base.
 if(p.neckPath){
  const [base,joint]=p.neckPath;
  loft(mesh,base,joint,[[0,.075*K,.078],[.25,.068*K,.071],[.72,.055*K,.061],[1,.050*K,.055]],skin,{ref:X,sides:24});
  E(joint,.050*K,.055,.055,skin,[X,F,up],18,12);
 }else E(loc(0,0,.522),.061*K,.069,.086,skin);
 const collar=[];for(let i=0;i<=32;i++){const t=i/32*Math.PI*2;collar.push(loc(Math.sin(t)*.087,Math.cos(t)*.075,.499-.013*Math.max(0,Math.cos(t))))}tube(mesh,collar,.008,c(hex(a.jerseyHex||u.jersey,-24),'jersey-seam'),8);
 // Small shield-like collar label follows the neckline, depth tested.
 const label=c('#e6e8e9','badge'),labelDark=c('#17365b','badge');
 const badge=(dx,z)=>loc(dx/W,chestSurface(p,z,dx,waist)+.009,z);
 if(!opts.personnel){patch(mesh,badge(-.012,.470),badge(.012,.470),badge(.010,.492),badge(-.010,.492),label);
 patch(mesh,badge(-.006,.478),badge(.006,.478),badge(.006,.488),badge(-.006,.488),labelDark);}
 if(opts.portraitHead)mesh.tris.length=0;
 // Head and helmet. A custom open-face shell, cheek protection and cage, never
 // a painted-on visor. Actual face sits behind the bars.
 const hc=p.head,Zh=p.headAxis||norm(lerp(up,unitZ,p.headUpright??.62)),rawX=norm(add(mul(X,Math.cos(deg(p.headTurn))),mul(F,Math.sin(deg(p.headTurn))))),Xh=(p.headAxis||(p.headUpright??.62)>.62)?norm(sub(rawX,mul(Zh,dot(rawX,Zh)))):rawX,Fh=norm(cross(Zh,Xh));
 const HS=1.12,H=(x,y,z)=>add(hc,add(add(mul(Xh,x*HS),mul(Fh,y*HS)),mul(Zh,z*HS)));
 E(hc,.106,.123,.130,faceSkin,[Xh,Fh,Zh],24,16);
 E(H(0,.113,-.010),.019,.021,.023,faceSkin,[Xh,Fh,Zh],16,10); // nose
 if(opts.portraitHead){
  // Match the native portrait's square eyes and centred pupils. Only the
  // front-facing equipment preview uses this scale and face layout.
  // Lift the eye line two pixels into the clear space above the mid rail.
  const facePixel=1/(142*HS),eyeWhite=c('#e7ded1'),eyeInk=c('#14151c'),brow=c(hex(HAIR_COLORS[a.hairColor]||'#272024',-21));
  const faceRect=(x,y,w,h,depth,mat)=>patch(mesh,
   H((x-64)*facePixel,depth,(32-y)*facePixel),
   H((x+w-64)*facePixel,depth,(32-y)*facePixel),
   H((x+w-64)*facePixel,depth,(32-y-h)*facePixel),
   H((x-64)*facePixel,depth,(32-y-h)*facePixel),mat);
  for(const x of [51,67]){
   faceRect(x,24,10,3,.126,brow);
   faceRect(x,29,10,4,.130,eyeWhite);
   faceRect(x+3,29,4,4,.134,eyeInk);
   faceRect(x+3,29,1,1,.138,c('#ffffff'));
  }
 }else{
 for(const side of [-1,1]){
  E(H(side*.037,.112,.023),.017,.006,.0065,c('#d6ccbf'),[Xh,Fh,Zh],12,8);
  E(H(side*.037,.119,.023),.0055,.0035,.0055,dark,[Xh,Fh,Zh],10,6);
  E(H(side*.039,.113,.040),.020,.007,.004,skinShade,[Xh,Fh,Zh],12,6);
 }
 }
 E(H(0,.111,-.050),.025,.008,.006,skinShade,[Xh,Fh,Zh],12,6);
 if(a.eyeBlack)for(const side of [-1,1])E(H(side*.040,.113,.003),.022,.009,.008,c('#282221'),[Xh,Fh,Zh],10,6);
 if(a.fieldJewellery==='on'&&a.grill!=='none'){const metal=c(a.grill.includes('gold')?'#d3aa53':'#dce9ed','metal');for(const j of [-2,-1,0,1,2])E(H(j*.008,.119,-.049),.004,.005,.004,metal,[Xh,Fh,Zh],6,4)}
 if(opts.helmetless){const hair=c(HAIR_COLORS[a.hairColor]||'#272024');if(a.hairStyle!=='shaved'){
   if(opts.personnel)E(H(0,-.012,.075),.102,.104,.073,hair,[Xh,Fh,Zh]);
   else {
    const full=/curly-top|afro|twists|braids|dreadlocks|long/.test(a.hairStyle);
    // Wrap the crown over the temples and back without covering the brow.
    E(H(0,-.009,.068),full?.117:.108,.124,full?.088:.069,hair,[Xh,Fh,Zh],24,16);
    E(H(0,-.059,.025),.096,.073,.101,hair,[Xh,Fh,Zh]);
    if(full)for(const side of [-1,1])E(H(.085*side,-.015,.041),.021,.073,.061,hair,[Xh,Fh,Zh]);
    if(a.hairStyle==='afro')E(H(0,-.02,.086),.143,.145,.112,hair,[Xh,Fh,Zh]);
    if(a.hairStyle==='mohawk')E(H(0,-.015,.104),.039,.13,.079,hair,[Xh,Fh,Zh]);
   }
  }
  if(a.fieldJewellery==='on'){for(const [side,key] of [[-1,'rightEarring'],[1,'leftEarring']]){const type=earring(a,key==='rightEarring'?'right':'left');if(type==='none')continue;const gem=c('#f4ffff','diamond'),metal=c('#c8d6dd','metal'),P=H(side*.099,.014,-.035);E(P,.009,.009,.011,metal,[Xh,Fh,Zh],10,6);if(type==='hoop'){const pts=[];for(let i=0;i<=14;i++){const t=i/14*Math.PI*2;pts.push(H(side*.107,.014+.010*Math.sin(t),-.047+.015*Math.cos(t)))}tube(mesh,pts,.0035,metal,6)}else if(type==='cross'){tube(mesh,[H(side*.110,.014,-.036),H(side*.110,.014,-.065)],.004,gem,6);tube(mesh,[H(side*.110,.004,-.047),H(side*.110,.024,-.047)],.004,metal,6)}else E(H(side*.106,.014,-.035),.0065,.007,.007,gem,[Xh,Fh,Zh],type==='princess'?4:8,5);}}
 }
 else{
  const shell=c(a.helmetHex||u.helmet,'shell'),helmetStripe=c(u.stripe||a.helmetHex||u.helmet,'shell-stripe'),lining=c('#18212d');
  helmetGeometry=helmetShell(mesh,{H,Xh,Fh,Zh,shell,stripe:helmetStripe,lining,team:teamKey(team),profile:equipment.helmet,number:a.number});
  helmetCage(mesh,{H,Xh,Fh,Zh,mask,shell,lining,style:equipment.cage,profile:equipment.helmet});
  if(a.mouthguard!=='none'){const mg=col(a,a.mouthguard,u,'jersey');E(H(0,.113,-.051),.022,.010,.007,mg,[Xh,Fh,Zh],12,8)}
  if(a.visor!=='none')helmetVisor(mesh,{H,Xh,Fh,Zh,profile:equipment.helmet,style:a.visor});
 }
 if(opts.portraitHead)return {mesh,rig:p};
 // A sleeve is a material on a continuous arm mesh; there is no skin-painted
 // underlay to peek through. Joint material follows the sleeve coverage.
 const armTopologies=[],handArt=[],footArt=[],armRanges=[];
 for(let i=0;i<2;i++){
  const r=p.arms[i],ss=r.side==='right'?'Right':'Left',sleeve=a['armSleeve'+ss],sleeveMat=col(a,a['armSleeveColor'+ss],u,'jersey');
  const upper=sleeve==='full'||sleeve==='upper'?sleeveMat:skin,fore=sleeve==='full'||sleeve==='forearm'?sleeveMat:skin;
  const U=norm(sub(r.elbow,r.shoulder)),A=norm(sub(r.hand,r.elbow)),s=r.side==='right'?-1:1;
  const wrist=sideOn(a.wristbands,r.side),wm=wrist?col(a,a.wristbandColor,u,'jersey'):fore;
  const bicepMat=sideOn(a.armBands,r.side)?col(a,a.armBandColor,u,'jersey'):null;
  const elbowMat=sideOn(a.elbowBands,r.side)?col(a,a.elbowBandColor,u,'jersey'):null;
  const armStart=mesh.tris.length;armTopologies.push(armSurface(mesh,p,r,{jersey,stripe,upper,fore,wristMat:wm,bicepMat,elbowMat,sleeveStyle:u.sleeveStyle,shoulderNumber:(opts.fieldNumbers??a.fieldNumbers)==='off'?null:a.number,numberInk:number,capProfile:equipment.cap}));armRanges.push([armStart,mesh.tris.length]);
  const glove=a.gloves==='none'?skin:a.gloves==='white'||a.gloves==='original'?c(WHITE,'glove'):c(EQUIPMENT_COLORS[a.gloves]||WHITE,'glove');
  // Use the hand-authored 2D silhouette extruded onto the wrist. Closed grip,
  // relaxed hands and true open catching/blocking hands are distinct forms.
  const gripBall=!!(p.ball&&r.gripFit);
  const mode=gripBall?'grip':['throw','press'].includes(r.handIntent)?'open':r.handIntent==='wrap'?'grip':r.handIntent==='relax'?'strideRelax':r.relaxed?'strideRelax':p.name==='throw_windup'&&i===1?'open':r.open?(/^(stance_WR|stance_LB|stance_RB|stance_DB|stance_TE|stance_DL|backpedal_[1-4])$/.test(p.name)?'relax':'open'):/^(run_|stride_|runflow_|runhuman_|runjog_|runaccel_|runsprint_|cut_|routecut_|hipturn_|shuffle_|backfluid_|brakestep_)/.test(p.name)?'relax':'grip';
  handArt.push(sculptHand(mesh,p,r,{glove,skin,mode,ball:gripBall?p.ball:null,cameraYaw:opts.yaw??63,cameraElevation:opts.elevation??13}));
 }
 // Art-directed original-style cleat silhouette and material panels on the 3D ankle.
 for(const l of p.legs){
  const shoe=a.cleatColor==='original'?c(WHITE,'shoe'):c(a.cleatColor==='team'?u.jersey:EQUIPMENT_COLORS[a.cleatColor]||WHITE,'shoe');
  const accent=a.cleatColor==='original'?c(u.socks,'shoe-trim'):c(hex(a.cleatColor==='team'?u.jersey:EQUIPMENT_COLORS[a.cleatColor]||WHITE,-32),'shoe');
  footArt.push(sculptCleat(mesh,l,{shoe,accent,white:c('#f8f7e9','lace'),sole:c('#1d2630','rubber')}));
 }

 // Optional molded waist equipment: attached to the waist, never recolored onto fabric.
 if(a.towel!=='none'){
  const side=a.towel==='right-hip'?-1:a.towel==='left-hip'?1:0,back=a.towel==='back'?-1:1,t=c(a.towelColor==='team'?u.jersey:EQUIPMENT_COLORS[a.towelColor]||WHITE),edge=c(hex(a.towelColor==='team'?u.jersey:EQUIPMENT_COLORS[a.towelColor]||WHITE,-34));
  const start=loc(side*.143*waist,back*.129,.082),width=.095,drop=.195;
  const run=/^(run|stride)/.test(p.name),q=p.stridePhase*2*Math.PI,trail=run?-.055-.018*Math.cos(2*q-.7):0,sway=run?.024*Math.sin(q-.5):0;
  const A=add(start,mul(X,-width/2)),B=add(start,mul(X,width/2)),C=add(B,[sway,back===1?Math.max(.016,.045+trail):-.045+trail,-drop+(run?.014:0)]),D=add(A,[sway,back===1?Math.max(.014,.034+trail):-.034+trail,-drop*.94+(run?.009:0)]);patch(mesh,A,B,C,D,t);tube(mesh,[A,D,C,B],.004,edge,6);
 }
 if(a.handWarmer!=='none'){
  const back=a.handWarmer==='back'?-1:1,wm=col(a,a.handWarmerColor,u,'jersey'),center=loc(0,back*.139,.095);E(center,.177,.060,.066,wm,[X,F,up],22,12);for(const sign of [-1,1])E(add(center,mul(X,sign*.165)),.010,.043,.044,dark,[X,F,up],14,10);
 }
 // Real metallic collar strands and pendants follow the torso, not individual
 // animation frames. Shapes are projected, depth-tested and partially occluded.
 if(a.fieldJewellery==='on'){
  const styles=[a.necklace,a.necklace2,a.necklace3].filter(n=>n!=='none'),links=[];
  styles.forEach((style,i)=>{
   const gold=style.includes('gold')||style==='rope'||a.pendant==='leek',metal=c(gold?'#d8a03f':'#c3d6de','metal'),gem=c(gold?'#fff4b6':'#efffff','diamond'),darkm=c(gold?'#725123':'#586975','metal'),pts=[],count=26;
   let span=.136+i*.014,depth=.089+i*.046;
   for(let j=0;j<=count;j++){const t=-1+2*j/count,xx=t*span,z=.515-depth*(1-Math.abs(t)**1.55)-i*.006,yy=chestSurface(p,z,xx,waist)+.023;pts.push(loc(xx/W,yy,z))}
   tube(mesh,pts,.014+(style.includes('cuban')?.003:0),darkm,8);
   for(let j=0;j<pts.length;j+=2){let g=pts[j];if(style==='heart-links'){
     const C=add(g,mul(F,.016)),P=(x,z)=>add(C,add(mul(X,x),mul(up,z)));
     const heart=[P(0,.006),P(-.006,.010),P(-.011,.004),P(-.009,-.002),P(0,-.013),P(.009,-.002),P(.011,.004),P(.006,.010),P(0,.006)];
     tube(mesh,heart,.0065,metal,5);E(P(0,-.002),.006,.005,.006,gem,[X,F,up],8,6);continue
    }E(add(g,mul(F,.009)),.016,.012,.014,j%4?metal:gem,[X,F,up],8,6);if(style==='diamond'||style.includes('tennis'))E(add(g,mul(F,.019)),.011,.011,.011,gem,[X,F,up],7,5);else E(add(g,mul(F,.020)),.009,.005,.005,gem,[X,F,up],6,5)}
   links.push(pts[Math.floor(count/2)]);
  });
  if(links.length&&a.pendant!=='none'){
   const end=links.at(-1),gold=a.pendant==='medallion',metal=c(gold?'#e2b14e':'#c1e4ee','metal'),gem=c('#f7ffff','diamond'),pos=add(add(end,mul(up,-.030)),mul(F,.016));
   if(a.pendant==='leek'){
    // Compact gold letter-link necklace, based on the WR's visible nameplate.
    const glyphs=[['100','100','100','111'],['111','100','110','111'],['111','100','110','111'],['101','110','110','101']];
    const start=add(end,mul(F,.024)),letterMetal=c('#e6bd74','metal');for(let n=0;n<glyphs.length;n++)for(let y=0;y<4;y++)for(let x=0;x<3;x++)if(glyphs[n][y][x]==='1'){
     const C=add(start,add(mul(X,(n*4+x-7)*.010),mul(up,(-.5-y)*.010)));E(C,.006,.006,.006,letterMetal,[X,F,up],6,4);
    }
   }else if(a.pendant==='cross'){tube(mesh,[add(pos,mul(up,.023)),add(pos,mul(up,-.030))],.009,metal,8);tube(mesh,[add(pos,mul(X,-.021)),add(pos,mul(X,.021))],.009,gem,8)}
   else if(a.pendant==='medallion')E(pos,.027,.010,.027,metal,[X,F,up],16,10);
   else E(pos,.023,.011,.024,gem,[X,F,up],6,4);
  }
 }
 // Five-point compression is limited to the actual leather/cloth boundary:
 // no ball pixels get buried in the jersey or arm. Preserve the existing
 // vertex sharing and the fixed-length skeleton; move only overlap vertices.
 let cradleContacts=null;
 if(p.ball&&p.cradle){
  const i=p.cradle.side,b=p.ball,arm=armTopologies[i].contactRings,hand=p.arms[i].gripFit,range=armRanges[i];
  const gap=vs=>Math.min(...vs.map(v=>ballDistance(b,v)*BALL_RADII.width));
  cradleContacts={fingers:gap([hand.map(0,.151,.003),hand.map(.022,.142,.003)]),palm:gap([hand.map(0,.062,.002),hand.map(.020,.047,.002)]),forearm:gap(arm.forearm),biceps:gap(arm.biceps),chest:gap(torsoTopology.contactVertices.map(v=>v.p))};
  const skinVerts=new Set();for(const tri of [...mesh.tris.slice(0,torsoEnd),...mesh.tris.slice(range[0],range[1])])for(const v of [tri.a,tri.b,tri.c])skinVerts.add(v);
  let adjusted=0,maxDepth=0;
  for(const v of skinVerts){const d=ballDistance(b,v.p);if(d<.001){maxDepth=Math.max(maxDepth,-d*BALL_RADII.width);v.p=pushOutside(b,v.p,.001);adjusted++}}
  cradleContacts.adjusted=adjusted;cradleContacts.maxDepth=maxDepth;
 }
 // Leather football has its own geometry/material, seams and laces; never
 // recolor it with a player/kit/fabric mask.
 if(p.ball){
  const b=p.ball.center,L=norm(p.ball.axis),normal=norm(add(add(mul(X,-.63),mul(F,.50)),mul(up,.56))),N=norm(sub(normal,mul(L,dot(normal,L)))),A=norm(cross(N,L)),B=norm(cross(L,A)),leather=c('#a64b26','leather'),leatherDark=c('#45251b','leather'),lace=c('#f5ede0','lace');
  E(b,BALL_RADII.width,BALL_RADII.width,BALL_RADII.length,leather,[A,B,L],22,15);
  const P=(x,y,z)=>add(b,add(add(mul(A,x),mul(B,y)),mul(L,z)));
  const seam=[];for(let j=0;j<=20;j++){let z=-.115+.230*j/20,se=Math.sqrt(Math.max(0,1-(z/.136)**2));seam.push(P(0,.073*se,z))}tube(mesh,seam,.0028,leatherDark,6);
  for(let j=0;j<5;j++){let z=-.035+j*.017,rr=.073*Math.sqrt(1-(z/.136)**2);tube(mesh,[P(-.013,rr-.002,z),P(0,rr+.003,z),P(.013,rr-.002,z)],.0037,lace,6)}
 }
 return {mesh,rig:p,appearance:a,uniform:u,torsoTopology,lowerTopology:lower,armTopologies,handArt,footArt,equipment,helmetGeometry,cradleContacts};
}
export function renderPlayer(appearance={},options={}){
 const {mesh,rig:p,appearance:a,uniform:u,equipment,helmetGeometry}=buildPlayer(appearance,options),frame=renderMesh(mesh,options);
 const numberPixels=frame.numberPixels;
 return {...frame,numberPixels,equipment,helmetGeometry,pose:p.motionName||p.name,hasBall:!!p.ball,feet:p.legs.map(l=>({ankle:l.ankle,sole:footContactPoint(l),contact:l.contact??null,pitch:l.footTilt,bank:l.footBank??0,flex:l.footFlex??0}))};
}
export function toCanvas(frame,canvasFactory=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}){
 const canvas=canvasFactory(frame.width,frame.height),g=canvas.getContext('2d'),im=g.createImageData(frame.width,frame.height);im.data.set(frame.data);g.putImageData(im,0,0);return canvas;
}
