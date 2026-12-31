// Route tracking articulates the thoracic spine independently of the hips and planted feet.
import {add,sub,mul,deg,norm,twoBone} from './rig.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function trackingRig(p,{look=0,leverage=0,press=0,read=0}={}){
 if(!look&&!leverage&&!press&&!read)return p;
 const twist=clamp(look*.30,-32,32),pivot=p.spineSection(.19).C;
 const rot=(v,a)=>{const t=deg(a),c=Math.cos(t),s=Math.sin(t);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]};
 const turn=(v,a=twist)=>add(pivot,rot(sub(v,pivot),a)),blend=z=>twist*sm((z-.19)/.29);
 const section=z=>{const s=p.spineSection(z),a=blend(z);return {...s,C:turn(s.C,a),X:rot(s.X,a),F:rot(s.F,a),U:rot(s.U,a)}};
 const X=rot(p.X,twist),F=rot(p.F,twist),up=rot(p.up,twist);
 const arms=p.arms.map((a,i)=>{
  const r={...a,shoulder:turn(a.shoulder),elbow:turn(a.elbow),hand:turn(a.hand)};
  // Defender's near hand shadows the receiver's hip/near shoulder; the other stays available for balance.
  const near=(i===0?1:-1)===leverage;
  if(press&&near){const goal=add(r.hand,add(mul(F,press*.048),add(mul(up,press*.033),mul(X,(i===0?-1:1)*.026))));[r.elbow,r.hand]=twoBone(r.shoulder,goal,.315,.275,sub(r.elbow,r.shoulder));r.handIntent='press';r.open=true;r.relaxed=false}
  return r;
 });
 const headAxis=p.headAxis?rot(p.headAxis,twist):null;
 return {...p,X,F,up,loc:(x,y,z)=>turn(p.loc(x,y,z),blend(z)),spineSection:section,head:turn(p.head),neck:turn(p.neck),neckPath:p.neckPath?.map(v=>turn(v)),headAxis,headTurn:clamp(look-twist,-78,78),arms};
}
