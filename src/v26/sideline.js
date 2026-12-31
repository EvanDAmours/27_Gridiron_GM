import {HAIR_COLORS} from './appearance.js';
// Same mesh/kit renderer as the active roster; stable reserve-player identities.
import {rig,add,mul,deg,norm,lerp,cross,sub,dot} from './rig.js';
import {buildPlayer} from './player.js';
import {material,renderMesh,ellipsoid,tube,patch} from './raster.js';
import {equipmentFor} from './equipmentProfiles.js';
import {helmetShell,helmetCage} from './helmet.js';
import {uniformFor} from './teamUniforms.js';
const buildBy=['lean','power','balanced','lean','balanced','power','lean','power','balanced'];
const stanceBy=[0,1,2,0,3,1,2,0,3];
const skinBy=['brown','light','medium','deep','olive','brown','light','medium','brown'];
const roleBy={lean:'WR',power:'OL',balanced:'LB'};
const hairBy=['crew-cut','buzz-cut','short-fade','shaved','curly-top','buzz-cut','side-part','crew-cut','braids'];
const athleteName=n=>/^(sit_(?:1|2|towel|parka)|stand_helmet_[12]|cheer_[12])$/.test(n);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function sidelineDescriptor(it,near,away,fx=1){
 if(!athleteName(it.name))return null;
 const seat=it.name.startsWith('sit_'),cheer=it.name.startsWith('cheer_'),idx=clamp(Math.round((it.x-(seat?37:35.2))/(seat?5.2:3.6)),0,seat?5:8);
 const slot=(idx+(near?0:2)+(seat?3:0))%9,build=buildBy[slot],skin=skinBy[(slot+(near?0:1))%9],f=(it.face||1)*fx;
 const helmeted=!seat&&(slot===2||slot===6||slot===8),helmetCarry=!seat&&!cheer&&!helmeted&&slot!==4;
 const yaw=seat?(near?f*155:f*20):(near?f*(155-(slot%3)*10):f*(28+(slot%3)*10));
 return {side:true,role:roleBy[build],build,skin,kit:away?'away':'home',pose:seat?'seat':cheer?'cheer':'watch',yaw,head:f*8,ball:false,special:'',pitch:0,roll:0,variant:it.name.endsWith('_2')?1:0,stance:stanceBy[slot],helmetless:!helmeted,helmetCarry,hair:hairBy[slot],hairColor:slot===1||slot===6?'brown':'black',wrist:slot===0||slot===7}
}
export function allSidelineDescriptors(){
 let all=[];
 for(const near of [false,true])for(const f of [-1,1])for(const v of [1,2]){
  for(let i=0;i<9;i++){const x=35.2+i*3.6;for(let name of ['stand_helmet_'+v,'cheer_'+v])all.push(sidelineDescriptor({name,x,face:f},near,!near))}
  for(let i=0;i<6;i++)for(const name of ['sit_1','sit_2','sit_towel','sit_parka'])all.push(sidelineDescriptor({name,x:37+i*5.2,face:f},near,!near));
 }
 return all;
}
function carriedHelmet(mesh,p,u,role,team='NYG'){
 const equipment=equipmentFor(role);
 const h=p.arms[0].hand,tilt=deg(72),Xh=[1,0,0],Fh=[0,Math.cos(tilt),Math.sin(tilt)],Zh=[0,-Math.sin(tilt),Math.cos(tilt)];
 // Facemask grip locates cage at the actual closed hand, shell hangs down.
 const origin=add(add(h,mul(Fh,-.18)),[-.025,0,.015]),sz=.94,H=(x,y,z)=>add(origin,add(add(mul(Xh,x*sz),mul(Fh,y*sz)),mul(Zh,z*sz)));
 const shell=material(u.helmet,'shell'),stripe=material(u.stripe||u.helmet,'shell-stripe'),lining=material('#18212d'),mask=material(u.mask,'facemask');
 helmetShell(mesh,{H,Xh,Fh,Zh,shell,stripe,lining,team:team,profile:equipment.helmet});helmetCage(mesh,{H,Xh,Fh,Zh,mask,shell,lining,profile:equipment.helmet,style:equipment.cage});
}
export function renderSideline(d,native){
 const seated=d.pose==='seat',pose=d.pose==='cheer'?'td_dance_1':'model_stand',p=rig(pose,d.build,{role:d.role,activity:pose==='model_stand'?{kind:seated?'side_seat':'side_stand',phase:0,variant:d.variant,stance:d.stance,carry:d.helmetCarry}:null});
 p.headTurn=d.head;p.ball=null;
 const look={...d.appearance,position:d.role,build:d.build,skinTone:d.skin,hairStyle:d.hair,hairColor:d.hairColor,skinHex:d.appearance?.skinHex,gloves:d.helmetless&&!d.helmetCarry?'none':d.appearance?.gloves||'white',wristbands:d.appearance?.wristbands||(d.wrist?'both':'none'),fieldNumbers:d.number?'mapped':'off',number:d.number||84,fieldJewellery:'off',necklace:'none',necklace2:'none',necklace3:'none',pendant:'none',helmet:d.helmetless?'none':'standard'};
 const opts={...native,team:d.team||'NYG',kit:d.kit,pose,yaw:d.yaw,rigOverride:p,helmetless:d.helmetless};
 const {mesh}=buildPlayer(look,opts);
 if(d.helmetless){
  const Z=p.headAxis||norm(lerp(p.up,[0,0,1],p.headUpright??.62)),raw=norm(add(mul(p.X,Math.cos(deg(p.headTurn))),mul(p.F,Math.sin(deg(p.headTurn))))),X=norm(sub(raw,mul(Z,dot(raw,Z)))),F=norm(cross(Z,X)),H=(x,y,z)=>add(p.head,add(add(mul(X,x*1.12),mul(F,y*1.12)),mul(Z,z*1.12))),color=HAIR_COLORS[d.hairColor]||'#211c21',hair=material(color);
  if(/braids|dreadlocks|twists|long/.test(d.hair))for(let i=0;i<13;i++){
   const a=Math.PI*(.78+i/12*1.44),xx=Math.cos(a)*.096,yy=Math.sin(a)*.09;
   tube(mesh,[H(xx,yy,.10),H(xx*1.10,yy*1.15,.035),H(xx*1.07,yy*1.22,-.09-(i%3)*.025)],d.hair==='dreadlocks'?.016:.013,hair,6);
  }
  if(d.hair==='curly-top')for(let i=0;i<10;i++){const a=i*Math.PI*.763;ellipsoid(mesh,H(Math.cos(a)*.07,Math.sin(a)*.065,.115+(i%2)*.016),X,F,Z,.027,.027,.028,hair,8,6)}
  if(d.portrait?.facialHair&&!['none','stubble'].includes(d.portrait.facialHair)){
   const beard=material(HAIR_COLORS[d.portrait.facialHairColor]||color),full=/beard/.test(d.portrait.facialHair);
   ellipsoid(mesh,H(0,.038,-.052),X,F,Z,full?.088:.037,.086,full?.065:.036,beard,18,12,(j)=>j>=6?beard:null);
  }
 }
 if(d.helmetCarry)carriedHelmet(mesh,p,uniformFor(d.team||'NYG',{away:d.kit==='away'}),d.role,d.team||'NYG');
 return renderMesh(mesh,opts);
}
