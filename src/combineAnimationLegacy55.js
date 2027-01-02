// Gridiron GM — Combine animation layer. Visual only; no career state, scoring, timers or DOM events.
// Native character pixels are split into overlapping articulated pieces, keeping all V4.1 cosmetics.
const PI = Math.PI, TAU = PI * 2;
const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const rad = a=>a*PI/180;
const pt=(x,y)=>({x,y});
const add=(a,b)=>pt(a.x+b.x,a.y+b.y);
const polar=(a,len,angle)=>add(a,pt(Math.sin(angle)*len,Math.cos(angle)*len));
const mix=(a,b,t)=>a+(b-a)*t;
const rot=(v,a)=>pt(v.x*Math.cos(a)-v.y*Math.sin(a),v.x*Math.sin(a)+v.y*Math.cos(a));
const cache = new WeakMap();
function canvas(w,h){const c=document.createElement('canvas'); c.width=w;c.height=h;return c;}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function poly(c,p,color){c.fillStyle=color;let min=Math.floor(Math.min(...p.map(a=>a[1]))), max=Math.ceil(Math.max(...p.map(a=>a[1])));for(let y=min;y<max;y++){let xs=[];for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[j],[d,e]=p[i];if((b<=y+.5&&e>y+.5)||(e<=y+.5&&b>y+.5))xs.push(a+(y+.5-b)*(d-a)/(e-b));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)c.fillRect(Math.ceil(xs[i]-.5),y,Math.max(0,Math.ceil(xs[i+1]-.5)-Math.ceil(xs[i]-.5)),1)}}
function line(c,a,b,width,col){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l*width/2,ny=dx/l*width/2;poly(c,[[a.x+nx,a.y+ny],[b.x+nx,b.y+ny],[b.x-nx,b.y-ny],[a.x-nx,a.y-ny]],col)}
function shadow(c,x,y,w=24){c.save();c.globalAlpha=.27;poly(c,[[x-w/2,y-1],[x+w/2,y-1],[x+w/2+4,y+2],[x+w/2,y+4],[x-w/2,y+4],[x-w/2-4,y+2]],'#071b21');c.restore()}

// Use the renderer's exact build transformation for masks and joint coordinates.
export function createCombineRig(sprite, config={}){
 if (!sprite || sprite.width!==128 || sprite.height!==256) return null;
 const build=config.build==='lean'?-.105:config.build==='power'?.115:0;
 const X=x=>Math.round(64+(x-64)*(1+build));
 const raw=sprite.getContext('2d').getImageData(0,0,128,256);
 const data=raw.data;
 const names=['head','body','lUpperArm','lForearm','rUpperArm','rForearm','lThigh','lShin','lFoot','rThigh','rShin','rFoot'];
 const pieces={};
 for(const n of names){const out=canvas(128,256);const ctx=out.getContext('2d'), img=ctx.createImageData(128,256); pieces[n]={canvas:out,ctx,img};}
 const copy=(name,i)=>{const a=pieces[name].img.data;a[i]=data[i];a[i+1]=data[i+1];a[i+2]=data[i+2];a[i+3]=data[i+3];};
 for(let y=0;y<256;y++)for(let x=0;x<128;x++){
  const i=(y*128+x)*4;if(!data[i+3])continue;
  const side=x<64?'l':'r', q=x<64?x:127-x;
  const armLimit=X(y<99?35:y<120?32:32);
  if(y<50){copy('head',i);if(y<47)continue;}
  const arm=y>=83&&y<=158&&q<armLimit;
  if(arm){
    if(y<=114)copy(side+'UpperArm',i);if(y>=106)copy(side+'Forearm',i);
    if(y<87)copy('body',i);
  }else if(y>=134){
    if(y<=192)copy(side+'Thigh',i);if(y>=180&&y<=239)copy(side+'Shin',i);if(y>=231)copy(side+'Foot',i);
    if(y<=140)copy('body',i);
  }else copy('body',i);
 }
 for(const k of names){const p=pieces[k];p.ctx.putImageData(p.img,0,0);pieces[k]=p.canvas}
 const src={hip:pt(64,136),neck:pt(64,49)};
 for(const [s,m] of [['l',1],['r',-1]]){
  const xs=x=>X(m===1?x:128-x);
  src[s+'Hip']=pt(xs(49),136);src[s+'Knee']=pt(xs(47),185);src[s+'Ankle']=pt(xs(46),235);src[s+'Toe']=pt(xs(32),250);
  src[s+'Shoulder']=pt(xs(29),82);src[s+'Elbow']=pt(xs(22),111);src[s+'Hand']=pt(xs(20),146);
 }
 // Preserve all original hair, eyes, skin and jewellery pixels; nonuniform
 // horizontal reprojection gives a modest three-quarter gaze toward the movement.
 // Not a synthesized true profile; no new face assets or character options.
 function headView(dir){
  const out=canvas(128,256),ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;
  const center=64+dir*6,left=38,right=90;
  for(let x=0;x<128;x++){
   const u=x<64 ? left+(x-left)*(center-left)/(64-left) : center+(x-64)*(right-center)/(right-64);
   const nx=x+1<64 ? left+(x+1-left)*(center-left)/(64-left) : center+(x+1-64)*(right-center)/(right-64);
   const a=Math.round(u),z=Math.round(nx);if(z>a)ctx.drawImage(pieces.head,x,0,1,52,a,0,z-a,52);
  }return out;
 }
 const headViews={left:headView(-1),right:headView(1)};
 const rig={sprite,pieces,src,config,headViews};cache.set(sprite,rig);return rig;
}
function rigFor(sprite){return sprite?.pieces?sprite:cache.get(sprite)||createCombineRig(sprite)}
function segment(c,img,a,b,A,B,thickness=1){
 const l=Math.hypot(b.x-a.x,b.y-a.y)||1,L=Math.hypot(B.x-A.x,B.y-A.y)||1;
 const a0=Math.atan2(b.y-a.y,b.x-a.x), a1=Math.atan2(B.y-A.y,B.x-A.x);
 c.save();c.translate(A.x,A.y);c.rotate(a1);c.scale(L/l,thickness);c.rotate(-a0);c.translate(-a.x,-a.y);c.drawImage(img,0,0);c.restore();
}
// angles measured from vertical down; positive is toward screen right. All distances native pixels.
function ikElbow(a,b,l1,l2,bend){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,d=clamp(len,Math.abs(l1-l2)+.01,l1+l2-.01);
 const ux=dx/len,uy=dy/len,along=(l1*l1-l2*l2+d*d)/(2*d),side=Math.sqrt(Math.max(0,l1*l1-along*along))*bend;
 return pt(a.x+ux*along-uy*side,a.y+uy*along+ux*side);
}
// Original hand-keyed 2D motion maps. Angles are degrees from down, not from the horizon.
// Each row is one meaningful phase of a movement. Interpolate at display frame rate.
function sampleKeys(keys,t){
 t=clamp(t);let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],u=clamp((t-a[0])/(b[0]-a[0]));const e=u*u*(3-2*u);
 return a.slice(1).map((v,j)=>mix(v,b[j+1],e));
}
// Throw: time, torso pitch, projected width, rear/lead thigh and shin, throwing
// upper/lower arm, guide upper/lower arm. Ball leaves the hand at 0.48.
const THROW_KEYS=[
 [0,  -5,.72,-21,  3, 23,-9, 22,132, -16,-132], // two-hand gather
 [.20,-12,.57,-29,  2, 26,-9,-88,172,  25,145], // hip load, nonthrowing arm guides
 [.34,-10,.61,-32, -3, 36,-12,-108,-170, 39,115], // cock behind shoulder
 [.48,  9,.87,-28,-12, 30,-8, 132,145,  -12,-50], // high release
 [.66, 19,.92,-24,-10, 17, 4,  62, 28,  -8,25], // follow-through
 [.80, 12,.80,-12,  0, 12, 2,  22, 11,  10,25], // recover
 [1,   -5,.72,-21,  3, 23,-9, 22,132, -16,-132]
];
// Front-foot strike, midstance, toe-off, heel recovery, knee drive and swing.
const RUN_KEYS=[
 [0, 35,-14, 3, -42,57],
 [.18,8,-8, 0, -8,90],
 [.37,-38,-22,-22, 31,129],
 [.52,-42,-102,-25, 42,133],
 [.68,37,-88,-8, 12,102],
 [.84,61,-45,5, -34,63],
 [1,35,-14,3,-42,57]
];
const CUT_KEYS=[
 [0,-19,-8,18,-5,-26,45,32,42],
 [.25,-39,-10,30,-10,-38,66,16,56],
 [.55,-28,-4,45,-14,24,109,-22,58],
 [.80,21,-26,27,5,-26,45,37,100],
 [1,-19,-8,18,-5,-26,45,32,42]
];
// Explicit upper/lower arm angles eliminate inverse-kinematic elbow flips.
// Near/far arms remain extended toward the incoming ball at contact.
const CATCH_KEYS=[
 [0,.68,.03,76,105,91,112],
 [.55,.65,.07,109,108,132,115],
 [1,.70,.03,82,107,100,113]
];
export const CATCH_CONTACT=.55;
const HIT_KEYS=[
 [0,.30,.78, -25,-12,32,-19, 20,115, -8,105],
 [.30,.51,.71,-39,-14,45,-26, 105,100, 90,99],
 [.55,.42,.80,-32,-16,32,-14, 99,86, 103,89],
 [1,.22,.88,-12,0,12,0, 12,65,-10,65]
];
const THROW_RELEASE=.48;
function skeleton(rig,kind,phase,dir,amount=0){
 const {src}=rig;let tilt=0,wide=1,drop=0,hipLine=1,headTilt=null,headWidth=1,arm={},leg={},handTargets={};const d=dir===-1?-1:1;
 const set=(side,thigh,shin,foot,upper,lower)=>{leg[side]=[rad(thigh),rad(shin),rad(foot)];arm[side]=[rad(upper),rad(lower)]};
 if(kind==='run'){
  const drive=1-clamp(amount);tilt=d*mix(.13,.62,drive);wide=mix(.61,.53,drive);hipLine=.52;headTilt=d*.10;headWidth=.82;
  for(const [side,k] of [['l',0],['r',.5]]){const [th,sh,ft,up,lo]=sampleKeys(RUN_KEYS,((phase+k)%1+1)%1);set(side,d*(th+drive*9),d*sh,d*ft,d*up,d*lo);}
 }else if(kind==='cut'){
  const q=((phase%1)+1)%1,[lt,ls,rt,rs,lu,ll,ru,rl]=sampleKeys(CUT_KEYS,q);
  tilt=d*(.22+.19*Math.sin(q*PI));wide=.86;hipLine=.84;headTilt=d*.08;
  set('l',lt+d*8,ls+d*4,-7,d*lu,d*ll);set('r',rt+d*8,rs+d*4,7,d*ru,d*rl);
 }else if(kind==='set'){
  // A low three-point start with one hand physically braced at turf level.
  tilt=d*1.33;wide=.55;hipLine=.55;headTilt=d*.48;headWidth=.84;
  set('l',-d*83,-d*55,-d*32,d*(-30),d*21);set('r',d*70,-d*66,d*3,d*28,d*6);
 }else if(kind==='crouch'||kind==='land'){
  const a=kind==='land'?Math.max(.18,1-clamp(amount)) : clamp(amount,.12,1);
  tilt=d*(.06+.24*a);wide=.91;hipLine=.85;headTilt=d*.05;
  set('l',-12-20*a,9+14*a,-4,-24-32*a,-15-28*a);
  set('r',12+20*a,-9-14*a,4,24+32*a,15+28*a);
 }else if(kind==='jump'){
  const q=clamp(phase),s=Math.sin(q*PI),reach=clamp(q/.3),down=clamp((q-.66)/.34);
  tilt=-d*.055;wide=.88;hipLine=.84;headTilt=-d*.04;
  // Extension, then one-handed Vertec reach, with the opposite arm acting as a counterbalance.
  set('l',-8-13*down,5+18*down,-5,-mix(103,52,down),-mix(123,38,down));
  set('r',9+17*down,-5-17*down,5,mix(145,170,reach)-down*29,mix(163,174,reach)-down*45);
 }else if(kind==='throw'){
  const [a,w,lt,ls,rt,rs,ru,rl,lu,ll]=sampleKeys(THROW_KEYS,amount);
  tilt=d*rad(a);wide=w;hipLine=.72;headTilt=d*rad(a*.18);headWidth=.88;
  // Interpolate the cock-to-release arc through the high arm slot (negative angle wraps).
  const upper=ru<-90?ru+360:ru;
  const q=clamp(amount);
  // The fast part is an overhand arc, not a full circle. Explicit interpolation through the overhead slot.
  let up=upper,lo=rl;if(q>=.34&&q<=.48){let u=(q-.34)/.14;u=u*u*(3-2*u);up=mix(252,132,u);lo=mix(190,145,u);}else if(q>=.20&&q<.34){const u=(q-.20)/.14;up=mix(272,252,u);lo=mix(172,190,u);}
  set('l',d*lt,d*ls,-d*12,d*up,d*lo);set('r',d*rt,d*rs,d*3,d*lu,d*ll);
  
 }else if(kind==='catch'){
  const [w,a,nu,nl,fu,fl]=sampleKeys(CATCH_KEYS,amount);tilt=d*a;wide=w;hipLine=.72;headTilt=d*.03;headWidth=.94;
  const near=d===1?'l':'r',far=near==='l'?'r':'l';
  set(near,-d*18,d*4,-d*4,d*nu,d*nl);
  set(far,d*22,-d*7,d*4,d*fu,d*fl);
 }else if(kind==='hit'){
  const [a,w,lt,ls,rt,rs,lu,ll,ru,rl]=sampleKeys(HIT_KEYS,amount);tilt=d*a;wide=w;hipLine=.77;headTilt=d*.15;headWidth=.87;
  set('l',d*lt,d*ls,0,d*lu,d*ll);set('r',d*rt,d*rs,0,d*ru,d*rl);
 }else if(kind==='bench'){
  tilt=-PI/2;wide=.50;hipLine=.68;set('l',76,1,-8,150,160);set('r',64,-9,8,155,165);
 }else{set('l',-5,0,0,-6,5);set('r',5,0,0,6,-5);}
 const bodyAt=(a)=>rot(pt((a.x-src.hip.x)*wide,a.y-src.hip.y),tilt);
 const joints={};
 for(const s of ['l','r']){
  const hip=bodyAt(src[s+'Hip']);hip.x*=hipLine;
  const shoulder=bodyAt(src[s+'Shoulder']);
  if(kind==='throw'&&s==='l'){const shift=amount<THROW_RELEASE?clamp((amount-.32)/(.48-.32)):clamp((.83-amount)/(.83-.48));shoulder.x+=d*shift*21;}
  let knee=polar(hip,48,leg[s][0]),ankle=polar(knee,50,leg[s][1]),toe=add(ankle,rot(pt(src[s+'Toe'].x-src[s+'Ankle'].x,15),leg[s][2]));
  let elbow=polar(shoulder,30,arm[s][0]),hand=polar(elbow,35,arm[s][1]);
  if(kind==='bench'){
   const a=clamp(amount),side=s==='l'?-1:1;hand=pt(-54+side*3,-23-36*a+side*1);elbow=ikElbow(shoulder,hand,30,35,side);
  }else if(handTargets[s]){
   hand=handTargets[s];const dx=hand.x-shoulder.x,dy=hand.y-shoulder.y,L=Math.hypot(dx,dy);if(L>64)hand=pt(shoulder.x+dx*64/L,shoulder.y+dy*64/L);
   elbow=ikElbow(shoulder,hand,30,35,s==='l'?-1:1);
  }
  joints[s]={hip,knee,ankle,toe,shoulder,elbow,hand};
 }
 if(kind==='set'){
  // Both feet and the lead hand lie on a common contact plane. The rear knee
  // folds in behind the hip while the front knee loads under the chest.
  const rear=joints.l,front=joints.r,ground=57;
  rear.ankle=pt(-d*65,ground-15);rear.knee=ikElbow(rear.hip,rear.ankle,48,50,d);rear.toe=pt(rear.ankle.x+d*11,ground);
  front.ankle=pt(d*5,ground-15);front.knee=ikElbow(front.hip,front.ankle,48,50,-d);front.toe=pt(front.ankle.x+d*12,ground);
  const k=joints.r,dx=d*12,dy=ground-5-k.shoulder.y,L=Math.hypot(dx,dy);k.hand=pt(k.shoulder.x+dx*Math.min(1,64/L),k.shoulder.y+dy*Math.min(1,64/L));k.elbow=ikElbow(k.shoulder,k.hand,30,35,-d);
 }
 const next={joints,tilt,wide,drop,kind,headTilt,headWidth};
 // Short transitional pose: start in the actual three-point stance and push
 // off before entering the stride cycle. Jump arms swing from load to reach.
 if((kind==='run'&&amount<.13)||(kind==='jump'&&phase<.18)){
  const from=kind==='run'?skeleton(rig,'set',0,dir,0):skeleton(rig,'crouch',0,dir,.75);
  let u=clamp(kind==='run'?amount/.13:phase/.18);u=u*u*(3-2*u);
  for(const k of ['tilt','wide','headTilt','headWidth'])next[k]=mix(from[k]??from.tilt,next[k]??next.tilt,u);
  for(const side of ['l','r'])for(const k of Object.keys(next.joints[side])){
   const a=from.joints[side][k],b=next.joints[side][k];next.joints[side][k]=pt(mix(a.x,b.x,u),mix(a.y,b.y,u));
  }
 }
 return next;
}
function rootAt(pose,x,ground,scale,hipY){
 const j=pose.joints,lowest=Math.max(j.l.toe.y,j.r.toe.y,j.l.ankle.y+13,j.r.ankle.y+13);
 return pt(x,hipY??(ground-lowest*scale));
}
function drawRig(c,rig,pose,x,ground,scale=1/3,options={}){
 const {src,pieces}=rig,j=pose.joints;
 // Plant the lowest shoe on the turf. In-flight motion is supplied by the game.
 const root=rootAt(pose,x,ground,scale,options.hipY),rootY=root.y,rootX=root.x;
 const world=a=>pt(rootX+a.x*scale,rootY+a.y*scale);
 c.save();c.translate(rootX,rootY);c.scale(scale,scale);c.imageSmoothingEnabled=false;
 const limb=(s,which)=>{const k=j[s];if(which==='leg'){segment(c,pieces[s+'Thigh'],src[s+'Hip'],src[s+'Knee'],k.hip,k.knee);segment(c,pieces[s+'Shin'],src[s+'Knee'],src[s+'Ankle'],k.knee,k.ankle);segment(c,pieces[s+'Foot'],src[s+'Ankle'],src[s+'Toe'],k.ankle,k.toe);}else{segment(c,pieces[s+'UpperArm'],src[s+'Shoulder'],src[s+'Elbow'],k.shoulder,k.elbow);segment(c,pieces[s+'Forearm'],src[s+'Elbow'],src[s+'Hand'],k.elbow,k.hand);}};
 const far=pose.kind==='throw'?'r':options.dir===-1?'l':'r',near=far==='l'?'r':'l';
 limb(far,'leg');limb(near,'leg');if(pose.kind!=='throw')limb(far,'arm');
 c.save();c.rotate(pose.tilt);c.scale(pose.wide,1);c.translate(-src.hip.x,-src.hip.y);c.drawImage(pieces.body,0,0);c.restore();
 // Stabilize head orientation independently of the tilted torso; preserve face, hair and earrings.
 const neck=rot(pt(0,src.neck.y-src.hip.y),pose.tilt);
 c.save();c.translate(neck.x,neck.y);c.rotate(pose.headTilt??pose.tilt);c.scale(pose.headWidth,1);c.translate(-src.neck.x,-src.neck.y);c.drawImage(['run','set','cut','throw','catch','hit'].includes(pose.kind)?(options.dir===-1?rig.headViews?.left:rig.headViews?.right)||pieces.head:pieces.head,0,0);c.restore();
 if(pose.kind==='throw')limb(far,'arm');limb(near,'arm');c.restore();return {leftHand:world(j.l.hand),rightHand:world(j.r.hand),hip:pt(rootX,rootY)};
}
// x/y preserve the legacy drawMe box, with ground at y+88. All animation state is read-only.
export function drawCombineAthlete(c,me,x,y,kind='stand',phase=0,{dir=1,amount=0,shadowY=null,scale=1/3}={}){
 const rig=rigFor(me);if(!rig)return null;
 const cx=x+24, ground=y+88;
 shadow(c,cx,shadowY??ground,kind==='run'?21:28);
 if(kind==='stand'){
  c.save();c.imageSmoothingEnabled=false;c.drawImage(rig.sprite,Math.round(cx-64*scale),Math.round(ground-256*scale),128*scale,256*scale);c.restore();return null;
 }
 const result=drawRig(c,rig,skeleton(rig,kind,phase,dir,amount),cx,ground,scale,{dir});
 if(kind==='run'||kind==='cut'){const tick=(phase%1+1)%1;if(tick<.24){c.save();c.globalAlpha=.5*(1-tick/.24);for(let i=0;i<4;i++)rect(c,cx-dir*(13+i*3+tick*18),ground-2-i%2*3,2,1,i%2?'#a3c79a':'#d2e2b9');c.restore();}}
 return result;
}
// The true midpoint of both gloves, calculated using the same rig as the draw.
export function getCombineCatchGrip(me,x,y,{dir=1,amount=CATCH_CONTACT,scale=1/3}={}){
 const rig=rigFor(me);if(!rig)return null;
 const pose=skeleton(rig,'catch',0,dir,amount),root=rootAt(pose,x+24,y+88,scale);
 const a=pose.joints.l.hand,b=pose.joints.r.hand;
 return {x:root.x+(a.x+b.x)*scale/2,y:root.y+(a.y+b.y)*scale/2};
}
// One shared release/ball path for both the live drill and the HTML preview.
export function drawQuarterbackBall(c,me,x,y,progress=null,target=null,dir=1){
 const rig=rigFor(me);if(!rig)return;
 const q=progress==null?0:clamp(progress),s=1/3;
 const pose=skeleton(rig,'throw',0,dir,Math.min(q,THROW_RELEASE));
 const root=rootAt(pose,x+24,y+88,s),h=pose.joints.l.hand;
 const from=pt(root.x+h.x*s,root.y+h.y*s);
 if(progress==null||q<THROW_RELEASE){drawFootball(c,from.x,from.y,-.4,.76);return from;}
 if(target&&q<=.92){return drawPassFlight(c,from,target,clamp((q-THROW_RELEASE)/(.92-THROW_RELEASE)));}
 return from;
}
// Preserve the game timing hit window at TX=92. The target is downfield,
 // with a separate visible timing lane; neither mechanic nor hit scores change.
export function drawQBTiming(c,x,tx=92,active=true){
 rect(c,24,158,286,8,'#142438');rect(c,27,160,280,4,'#536b78');
 const px=v=>Math.max(27,Math.min(307,Math.round(v-3)));
 rect(c,px(tx-14),160,28,4,'#38876c');rect(c,px(tx-3.5),159,7,6,'#f3bb3d');
 if(active)rect(c,px(x)-1,157,3,9,'#f4f3e9');
}
// Backdrops are deterministic, cached by logical dimensions and drill; no per-frame random noise.
const scenes=new Map();
const scoutCache=new Map();
function shade(hex,n){const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16));return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,v+n)).toString(16).padStart(2,'0')).join('');}
// Draw a completely original 64×128 pixel-art sideline character. Same stepped
// outlines, selective highlights, face structure and clothing folds as the athlete.
export function createCombineScout(coat='#254d76',skin='#b7835e',cap='#1d2b3c'){
 const key=[coat,skin,cap].join(':');if(scoutCache.has(key))return scoutCache.get(key);
 const b=canvas(64,128),c=b.getContext('2d'),O='#111820',S=shade(skin,-35),L=shade(skin,24),D=shade(coat,-46),H=shade(coat,33);
 const P=(v,col)=>poly(c,v,col),R=(x,y,w,h,col)=>rect(c,x,y,w,h,col);
 // Shoes and trousers, slightly staggered stance.
 P([[13,102],[28,102],[29,117],[36,121],[36,125],[8,125],[6,121],[13,116]],O);
 P([[34,103],[48,102],[50,117],[59,120],[60,125],[33,125],[30,121],[34,116]],O);
 P([[14,117],[27,117],[32,120],[33,123],[9,123],[10,120]],'#52616a');R(9,123,24,1,'#cbd3d7');
 P([[35,117],[47,117],[55,120],[57,123],[33,123],[33,120]],'#394753');R(33,123,24,1,'#cbd3d7');
 R(18,118,5,1,'#e3e8e9');R(41,118,5,1,'#e3e8e9');
 P([[12,65],[48,65],[50,77],[45,96],[48,116],[34,117],[31,98],[29,86],[25,98],[27,116],[12,117],[11,96],[10,79]],O);
 P([[14,69],[46,69],[47,78],[42,97],[45,114],[36,114],[34,98],[31,82],[28,83],[23,98],[24,114],[15,114],[14,95],[13,79]],'#394657');
 P([[15,71],[22,71],[21,87],[18,98],[20,113],[15,113],[14,96]],'#546477');
 P([[37,73],[44,72],[44,80],[39,97],[42,113],[36,113],[34,98]],'#25323f');
 R(18,96,5,2,'#6b7985');R(37,96,5,2,'#4d5c6a');R(14,71,31,3,'#202c37');R(29,71,7,2,'#9aa7ad');
 // Far shoulder and bent supporting arm.
 P([[42,32],[50,35],[55,43],[56,55],[61,62],[58,68],[47,62],[43,50],[40,44]],O);
 P([[45,35],[50,38],[53,45],[52,51],[46,52],[43,43]],D);
 P([[47,51],[53,50],[55,56],[59,62],[56,65],[49,61],[46,55]],skin);
 P([[49,52],[51,52],[53,58],[57,62],[55,63],[51,59]],L);
 // Neck; angular polo silhouette, shoulder seam, sleeve, folds.
 P([[22,23],[39,23],[41,32],[46,35],[35,43],[18,36],[21,31]],O);
 P([[24,25],[37,25],[38,32],[42,35],[34,40],[22,35],[24,31]],S);
 P([[19,31],[26,33],[32,38],[39,32],[45,33],[50,43],[47,51],[46,65],[48,70],[42,74],[14,74],[10,69],[12,48],[8,43],[11,35]],O);
 P([[12,37],[19,34],[26,36],[32,41],[39,34],[45,35],[47,43],[44,49],[43,65],[45,70],[40,71],[15,71],[13,68],[15,47],[11,43]],coat);
 P([[12,38],[19,35],[25,37],[23,41],[16,41],[15,46],[11,43]],H);
 P([[17,49],[21,51],[20,63],[16,68],[13,68],[15,55]],D);
 P([[42,41],[45,43],[42,50],[41,63],[44,68],[39,70],[38,65],[40,52]],D);
 P([[23,64],[27,66],[36,65],[39,69],[27,69]],H);
 P([[25,33],[31,38],[27,43],[23,37]],D);P([[39,33],[33,39],[37,42],[42,36]],D);
 R(32,41,2,17,D);R(33,43,1,1,'#dce3e5');R(33,48,1,1,'#dce3e5');
 // lanyard and credential.
 P([[24,35],[27,35],[33,53],[36,53],[41,35],[43,35],[37,54],[33,58],[30,55]],'#d4dce4');
 R(29,53,11,14,O);R(30,54,9,11,'#e7eae1');R(31,55,7,3,'#4f7da1');R(31,60,6,1,'#85919c');R(31,62,5,1,'#85919c');
 // Face with ears, brow, nose, stepped cheek, jaw and shaded temple.
 P([[18,9],[23,4],[36,4],[42,10],[43,16],[47,18],[47,22],[43,23],[43,27],[38,30],[34,33],[25,31],[21,27],[18,25],[15,22],[15,16],[18,15]],O);
 P([[20,10],[24,7],[36,7],[40,11],[41,17],[44,19],[44,21],[41,23],[41,26],[37,28],[33,30],[26,29],[23,25],[19,24],[17,21],[17,17],[20,16]],skin);
 P([[20,12],[24,10],[25,17],[23,22],[26,27],[23,26],[20,23],[19,18]],S);
 P([[35,13],[39,14],[39,18],[37,20],[41,21],[40,23],[37,23],[39,25],[36,27],[32,28],[32,25],[35,22],[35,17]],L);
 R(18,18,3,4,S);R(18,18,1,2,L);R(31,15,7,2,O);R(33,17,5,2,'#e8e0d5');R(36,17,2,2,O);R(35,25,5,1,S);R(26,29,8,1,S);
 // cap panel and brim, hair under cap.
 P([[17,14],[16,9],[18,4],[23,1],[37,1],[43,5],[45,10],[53,12],[54,15],[42,16],[32,13],[20,15]],O);
 P([[18,12],[18,8],[21,4],[25,3],[36,3],[41,6],[43,10],[42,12],[31,11],[23,13]],cap);
 P([[20,7],[24,4],[35,4],[39,6],[40,8],[24,7],[20,10]],shade(cap,30));
 R(29,4,2,6,shade(cap,13));P([[34,11],[43,11],[51,13],[51,14],[43,14],[36,12]],shade(cap,-16));R(19,13,8,2,'#252326');
 // Clipboard held at an angle; far hand supports lower outer corner.
 P([[38,47],[62,51],[61,77],[36,73]],O);
 P([[39,49],[60,53],[59,75],[38,71]],'#8e6342');
 P([[41,51],[58,54],[57,72],[40,69]],'#f5efdd');
 P([[47,49],[55,50],[55,54],[47,53]],'#71828d');R(48,50,5,1,'#d5dfe3');
 for(let i=0;i<4;i++)P([[43,56+i*3],[55,58+i*3],[55,59+i*3],[43,57+i*3]],'#a0a6a4');
 P([[57,63],[62,64],[63,69],[61,73],[57,72],[56,69]],O);P([[58,64],[61,65],[61,69],[60,71],[58,70]],skin);R(59,65,2,2,L);
 // Near arm bent naturally across chest; writing hand, pen and cuff.
 P([[10,39],[15,39],[21,44],[21,53],[19,57],[27,60],[38,53],[43,53],[46,56],[45,61],[41,64],[36,63],[25,69],[18,68],[10,62],[8,53]],O);
 P([[11,40],[15,41],[19,45],[19,52],[17,54],[10,53],[10,46]],coat);R(11,42,5,2,H);
 P([[10,54],[17,55],[17,58],[25,63],[37,55],[40,55],[42,57],[41,61],[36,60],[25,66],[19,65],[12,60]],skin);
 P([[11,54],[14,55],[15,59],[19,62],[25,64],[36,57],[38,56],[38,58],[25,66],[18,64],[12,59]],L);
 P([[37,55],[39,52],[43,52],[45,55],[44,58],[41,58],[42,61],[39,62],[36,59]],skin);R(40,53,2,2,L);
 P([[41,52],[43,51],[51,59],[50,60]],'#1a283a');R(50,59,1,2,'#d5e2ea');
 scoutCache.set(key,b);return b;
}
function human(c,x,y,coat,skin='#b77b50',mirror=false){
 const sprite=createCombineScout(coat,skin,coat==='#1a3e62'?'#182b40':'#263747');
 shadow(c,x,y,15);c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
 c.imageSmoothingEnabled=false;c.drawImage(sprite,-32/3,-128/3,64/3,128/3);c.restore();
}
function glyph(c,text,x,y,col='#dae8f1',size=1){
 // Compact original bitmap alphabet for environmental signage.
 const a={A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['011','100','101','101','011'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],J:['001','001','001','101','010'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','111','101'],O:['010','101','101','101','010'],P:['110','101','110','100','100'],Q:['010','101','101','111','011'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['101','101','111','111','101'],X:['101','101','010','101','101'],Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['110','001','010','100','111'],'3':['110','001','010','001','110'],'4':['101','101','111','001','001'],'5':['111','100','110','001','110'],'6':['011','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','110']};
 for(const ch of text){const m=a[ch];if(m)m.forEach((r,j)=>[...r].forEach((d,i)=>{if(d==='1')rect(c,x+i*size,y+j*size,size,size,col)}));x+=4*size;}
}
function buildScene(kind,W,H){
 const b=canvas(W*3,H*3),c=b.getContext('2d');c.setTransform(3,0,0,3,0,0);c.imageSmoothingEnabled=false;
 rect(c,0,0,W,H,'#15263b');
 // Stadium upper bowl: blue steel trusses, pools of light, spectator banks and media rail.
 for(let x=0;x<W;x+=64){poly(c,[[x,0],[x+4,0],[x+40,29],[x+34,29]],'#223c53');poly(c,[[x+60,0],[x+64,0],[x+28,29],[x+24,29]],'#263d52');}
 rect(c,0,29,W,26,'#20374d');for(let y=30;y<52;y+=5){rect(c,0,y,W,1,'#12243b');for(let x=2;x<W;x+=5){const hash=(x*71+y*29)%19;rect(c,x+(y%3),y+1,2,2,hash<4?'#557b95':hash<7?'#8096aa':hash<12?'#334b60':'#2b4057');}}
 rect(c,0,52,W,3,'#859fb2');rect(c,0,55,W,8,'#203b58');
 for(let x=0;x<W;x+=80){rect(c,x+3,56,74,6,'#264d74');glyph(c,'COMBINE',x+7,57,'#a1bfd2');}
 // Green practice turf with textured stripes, shallow perspective and sideline coaching staff.
 rect(c,0,63,W,H-63,'#285e39');for(let y=64;y<H;y+=8)rect(c,0,y,W,4,y%16===0?'#316b43':'#2d6540');
 for(let i=0;i<190;i++){const x=(i*73+11)%W,y=65+(i*47+19)%(H-66);rect(c,x,y,1,1,i%2?'#3c7549':'#245936');}
 rect(c,0,65,W,2,'#c8d8b8');rect(c,0,68,W,1,'#759b78');
 if(kind==='forty'){
  for(let i=0;i<=8;i++){const x=20+i*35;rect(c,x,75,1,82,'#c5d9bc');for(let y=92;y<151;y+=20)rect(c,x-4,y,9,1,'#b5ccad');}
  rect(c,20,80,2,69,'#e6efd8');rect(c,300,75,3,82,'#f6e1a4');
  rect(c,297,74,2,73,'#122c3a');rect(c,306,74,2,73,'#122c3a');rect(c,297,74,11,2,'#cbdce2');
  human(c,15,76,'#d3b464','#c79164');human(c,304,76,'#e4b44f','#a96c43',true);
 }else if(kind==='forty-long'){
  // World-space yard lines and staff rendered by fortyTimingView.
 }else if(kind==='gauntlet'){
  rect(c,14,77,W-28,1,'#bad0b3');rect(c,14,155,W-28,1,'#a2bd9c');
 }else if(kind==='bench'){
  // Rubber mat, bench rack and a bench spotter - positioned behind the lifter.
  poly(c,[[53,89],[267,89],[293,159],[27,159]],'#24323c');poly(c,[[59,94],[260,94],[280,153],[40,153]],'#3b4850');
  for(let x=50;x<280;x+=18)rect(c,x,151,10,1,'#55626b');
  human(c,117,105,'#1a3e62','#b7835e');human(c,211,104,'#cc9e42','#8c583d',true);
 }else{
  rect(c,14,77,293,1,'#bad0b3');rect(c,14,155,293,1,'#a2bd9c');
  human(c,15,93,'#d4ae4d','#ad7b5b');human(c,304,93,'#254d76','#c08b61',true);
  if(kind==='skill'){rect(c,255,75,50,2,'#749584');glyph(c,'POSITION',260,68,'#c9d6bf')}
 }
 // A clean top HUD area is reserved for existing timer/score labels.
 rect(c,0,0,W,27,'#142438');rect(c,0,27,W,1,'#416078');
 return b;
}
export function drawCombineScene(c,kind,W=320,H=168){const key=kind+':'+W+'x'+H;if(!scenes.has(key))scenes.set(key,buildScene(kind,W,H));c.drawImage(scenes.get(key),0,0,W,H);}
export function drawStartingBlocks(c,x,y){rect(c,x-11,y-1,14,2,'#bfc8c6');poly(c,[[x-11,y-3],[x-7,y-10],[x-3,y-10],[x-2,y-2]],'#657888');poly(c,[[x-5,y-2],[x-1,y-7],[x+3,y-7],[x+4,y-1]],'#b5bcc3');}
export function drawCone(c,x,y){shadow(c,x,y,12);poly(c,[[x-5,y],[x-2,y-11],[x+2,y-11],[x+5,y]],'#b74920');poly(c,[[x-3,y-2],[x-1,y-10],[x+1,y-10],[x+3,y-2]],'#ff952f');rect(c,x-3,y-5,6,2,'#fff0bd');rect(c,x-7,y,14,2,'#f77a23');}
// Side-on barbell: the bar's axis points toward the camera, so the near plates
// obscure the far plates and only the short sleeve/hub is visible.
function weightSide(c,x,y){
 x=Math.round(x);y=Math.round(y);
 const disc=(cx,cy,r,color)=>{for(let dy=-r;dy<=r;dy++){const half=Math.floor(Math.sqrt(r*r-dy*dy));rect(c,cx-half,cy+dy,half*2+1,1,color);}};
 // Slight depth to suggest a stack of plates, without exposing a long shaft.
 disc(x-3,y-1,13,'#101820');disc(x-2,y-1,12,'#49535b');
 disc(x+1,y,13,'#11191f');disc(x+1,y,11,'#455059');
 disc(x+1,y,9,'#29343b');disc(x+1,y,7,'#333f48');
 rect(c,x-3,y-10,7,1,'#77818a');rect(c,x-8,y-6,1,6,'#66727c');
 rect(c,x+8,y+3,1,6,'#20282e');rect(c,x-4,y+10,8,1,'#121b22');
 // Metal collar and the bar end, square pixels around a circular plate face.
 disc(x+1,y,4,'#101820');disc(x+1,y,3,'#9eafb9');disc(x+1,y,1,'#53616c');
}
export function drawBenchAthlete(c,me,lift=0,strain=0){
 const rig=rigFor(me);if(!rig)return;
 // Bench pads and steel frame.
 shadow(c,160,156,123);rect(c,105,128,112,5,'#111e29');rect(c,110,126,100,4,'#4d5965');rect(c,113,133,5,21,'#aabaC5');rect(c,204,133,5,21,'#aabac5');rect(c,105,153,21,3,'#7d919d');rect(c,196,153,21,3,'#7d919d');
 // The two side-view rack uprights overlap in depth; the hooks face the chest.
 for(const [x,y,col] of [[147,81,'#405462'],[150,83,'#647a89']]){rect(c,x,y,4,128-y,col);rect(c,x+1,y+1,1,126-y,'#a4b3bd');rect(c,x,y,10,3,'#9daeb9');rect(c,x+7,y-3,3,6,'#9daeb9');}
 const q=clamp(1-lift),a=lift>0?(q<.36?1-Math.pow(1-q/.36,2):Math.pow(1-(q-.36)/.64,1.35)):0;
 const pose=skeleton(rig,'bench',0,1,clamp(a+strain*.09));const hands=drawRig(c,rig,pose,183,0,.37,{hipY:122,dir:1});
 // Both hands share one foreshortened bar axis. Draw the near weight face
 // over the near-hand grip so it rises and lowers with the actual joints.
 weightSide(c,hands.rightHand.x,hands.rightHand.y);

}
export function drawFootball(c,x,y,angle=0,scale=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);poly(c,[[-7,0],[-4,-4],[3,-4],[7,0],[3,4],[-4,4]],'#231c1b');poly(c,[[-5,0],[-3,-3],[2,-3],[5,0],[2,3],[-3,3]],'#a46031');rect(c,-2,-1,4,1,'#f8e9ca');rect(c,-1,-2,1,3,'#f8e9ca');rect(c,1,-2,1,3,'#f8e9ca');c.restore();
}
export function drawPassFlight(c,from,to,t){t=clamp(t);const x=mix(from.x,to.x,t),y=mix(from.y,to.y,t)-Math.sin(t*PI)*18;drawFootball(c,x,y,t*TAU,.8);return {x,y};}
export function drawSkillTarget(c,pos,x,y=105){
 if(pos==='QB'){rect(c,x-1,y+9,2,15,'#bccbd9');rect(c,x-10,y-10,20,20,'#182537');rect(c,x-8,y-8,16,16,'#e7ebdf');rect(c,x-6,y-6,12,12,'#e25a47');rect(c,x-3,y-3,6,6,'#f8f6e6');rect(c,x-1,y-1,2,2,'#dc453a');}
 else if(pos==='RB')drawCone(c,x,y+18);
 else if(['LB','DL','DE'].includes(pos)){rect(c,x-8,y-17,16,36,'#172b3b');rect(c,x-6,y-16,12,33,'#bc5141');rect(c,x-6,y-5,12,4,'#f5d2a9');rect(c,x-12,y+17,24,3,'#172b3b');}
 else drawFootball(c,x,y,-.2);
}

