import {rig,blendRig,add,mul,norm,twoBone} from './rig.js';
const C=x=>Math.max(0,Math.min(1,x)),sm=x=>C(x)**2*(3-2*C(x));
function arm(p,i,point,open){const a=p.arms[i],[elbow,hand]=twoBone(a.shoulder,point,.315,.275,add(mul(p.X,i?.7:-.7),mul(p.up,-.5)));return {...a,elbow,hand,open,relaxed:false,handIntent:open?'press':'ball',activation:.65}}
export function interactionRig45(d){
 const u=C((d.eventStage??0)/(d.event==="approach45"?3:7)),k=d.variant||'body',side=d.handSide===-1?-1:1,breaking=d.event==='break45',pre=d.event==='approach45';
 const make=n=>rig(n,d.build,{role:d.role}),recover=pre?0:sm((u-.45)/.55),reach=pre?sm(.16+.84*u):1-sm((u-.14)/.48);
 const airborne=['jump','tip'].includes(k),high=['high','jump','tip'].includes(k),low=k==='scoop',toe=k==='toe',back=k==='shoulder';
 const stride=make((breaking||pre?'runhuman_':'runhuman_ball_')+(1+Math.floor(pre?16+u*7:u*14))),stance=make('stance_RB');
 let p=blendRig(stride,stance,Math.min(.8,(toe?.64:low?.60:airborne?.55:.30)*(1-recover)+(airborne?.50*Math.sin(Math.PI*C((u-.48)/.42))**2:0)),'catch_chest',{ball:'none'});
 if(breaking){
  const near=side>0?1:0,z=k==='tip'?.94:k==='rake'?.40:.64;
  p.arms=p.arms.map((a,i)=>arm(p,i,p.loc((i?1:-1)*(i===near?.12:.29),i===near?.48:.13,i===near?z*(1-recover)+.15*recover:.12),true));
  p.headTurn=-side*19*(1-recover);p.ball=null;
 }else{
  const front=(k==='extend'?.59:back?.30:.42)*reach+.22*(1-reach),z=(low?-.04:high?.91:toe?.45:.38)*reach+.27*(1-reach),x=(k==='shield'?-side*.16:back?side*.28:0)*reach;
  const mid=mul(add(p.arms[0].shoulder,p.arms[1].shoulder),.5);
  // Aim overhead in gravity space. Trunk-local up leans forward on a sprint.
  p.arms=p.arms.map((a,i)=>{
   const spread=(i?1:-1)*(.105+(pre?.035:0));
   const point=high?add(mid,[spread,.32-(airborne?.15:.11)*reach,.06+(airborne?.496:.472)*reach]):p.loc(x+spread,front,z);
   return arm(p,i,high?add(mul(point,reach),mul(p.loc(spread,.25,.28),1-reach)):point,pre);
  });
  const gaze=d.gaze==null?(back?side*56:0):-d.gaze,track=pre?1:1-sm((u-.09)/.45);
  p.headTurn=gaze*track;
  const pitch=(high?-(pre?14+18*reach:32*reach):low?24:6)+(pre?0:13*Math.sin(Math.PI*u)) ;
  const rad=pitch*Math.PI/180,yaw=p.headTurn*Math.PI/180;
  p.headAxis=norm([-Math.sin(yaw)*Math.sin(rad),Math.cos(yaw)*Math.sin(rad),Math.cos(rad)]);
  if(!pre){p.name='catch_chest';p.eventGrip=true;p.ballGrip='both';p.ball=p.contactBall={center:add(mul(add(p.arms[0].hand,p.arms[1].hand),.5),high?[0,.04,.075*reach]:mul(p.F,.04)),axis:high?norm([.18,1,.52]):norm(add(p.F,mul(p.up,.32)))};p.receive=recover>.75?['chest',7]:null}
 }
 // Two successive supports for a boundary catch. Never stretch the cleat mesh.
 if(toe){
  for(let i=0;i<2;i++){
   const l=p.legs[i],plant=i===0?u<.48:u>=.42,foot=p.loc((i?1:-1)*.16,i?.20:-.12,-p.hip[2]+.105+(plant?0:.07*Math.sin(Math.PI*u)));
   const [knee,ankle]=twoBone(l.hip,foot,l.upperLen||.44,l.lowerLen||.43,p.F);
   p.legs[i]={...l,knee,ankle,footTilt:plant?-12:3,footFlex:plant?12:0,contact:plant};
  }
 }
 const lift=k==="jump"?.245*(pre?sm((u-.15)/.85):1-sm((u-.05)/.43)):k==="high"?.04*(pre?sm(u):1-sm(u/.35)):airborne?(pre?.055:.25)*Math.sin(Math.PI*u)**2:high&&!pre?.045*Math.sin(Math.PI*u)**2:0;
 return {p,lift,pitch:0,roll:0,viewYaw:d.catchYaw};
}
