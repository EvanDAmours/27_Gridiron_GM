import {interactionRig45} from './interactionRig45.js';
// Presentation-only motion clips. Native result and possession remain authoritative.
import {rig,blendRig,add,sub,mul,norm,lerp,twoBone} from './rig.js';
const C=x=>Math.max(0,Math.min(1,x)), smooth=x=>C(x)**2*(3-2*C(x));
const armTo=(p,i,goal,open=true)=>{
 const a=p.arms[i],s=i?1:-1,[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,add(mul(p.X,s*.75),mul(p.up,-.55)));
 return {...a,elbow,hand,open,relaxed:false,handIntent:open?'press':'ball',activation:.55};
};
const catchHands=(p,high,secure)=>{
 const u=C(secure),z=high>.5?.83:.34,front=high>.5?.26:.40;
 p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*.115,front,z),true));
 if(p.ball){p.ball={center:add(lerp(p.arms[0].hand,p.arms[1].hand,.5),mul(p.F,.052)),axis:norm(add(mul(p.up,.92),mul(p.F,.25)))};p.ballGrip='both';p.receive=[high>.5?'high':'chest',1+Math.round(u*8)]}
 return p;
};
export function eventRig(d){
 if(["catch45","break45","approach45"].includes(d.event))return interactionRig45(d);
 const stage=d.eventStage??0,base=pose=>rig(pose,d.build,{role:d.role}),stride=base('runhuman_'+(1+4*((stage+2)%6))),carry=base('runhuman_ball_'+(1+4*((stage+2)%6)));
 let p,lift=0,pitch=0,roll=0;
 switch(d.event){
 case 'trailread':case 'trailpick':{
  const caught=d.event==='trailpick',side=Math.sign(d.yaw),i=caught?8+stage:stage;
  // Helmet leads the pivot. The outside leg keeps driving during the look.
  const yaw=[78,77,70,53,31,6,-23,-46,-59,-63,-69,-72,-76][i];
  const phase=[1,5,9,13,17,21,1,4,5,6,8,11,15][i];
  const run=base('runhuman_'+phase);
  if(i===12)p=base('runhuman_ball_15');
  else{
   const plant=[0,0,0,.12,.37,.58,.47,.25,.14,.18,.32,.08][i];
   p=blendRig(run,base('stance_DB'),plant,'trail',{ball:'none'});
   p.headTurn=side*[0,26,55,74,79,72,48,27,17,11,6,2][i];
   if(i>=5){
    const y=[.22,.35,.46,.49,.43,.33,.24][i-5],z=[.38,.56,.72,.74,.59,.37,.28][i-5];
    p.arms=p.arms.map((a,j)=>armTo(p,j,p.loc((j?1:-1)*(i===5?.25:.108),y,z)));
    if(caught){
     p.name='catch_high';p.eventGrip=true;p.ballGrip='both';
     p.ball=p.contactBall={center:p.loc(0,y+.04,z+.035),axis:norm(add(p.F,mul(p.up,.32)))};
     p.receive=i>=10?['chest',i===10?3:7]:null;
    }
   }
  }
  lift=[0,0,0,0,0,0,.025,.105,.15,.095,.012,0,0][i];
  return {p,lift,pitch:0,roll:0,viewYaw:side*yaw};
 }
 case 'present':case 'gather':case 'highpoint':case 'challenge':{
  const prep=d.event==='present',duel=d.event==='highpoint',swat=d.event==='challenge';
  if(duel||swat){
   const k=swat?[0,1,3,4][stage]:stage;
   const sink=[0,0,.24,.7,1,.28][k];
   p=blendRig(base('catch_high'),base('stance_RB'),sink,'contest',{ball:'none'});
   lift=(swat?[.065,.13,.07,0]:[.16,.27,.30,.09,0,0])[stage];
   if(swat){
    const near=d.yaw>0?1:0;
    p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*.23,i===near?.47:.34,i===near?[.8,.94,.62,.24][stage]:[.46,.58,.31,.14][stage])));
    p.ball=null;p.headTurn=12;break;
   }
   if(stage===5){p=carry;break}
   const [y,z]=[[.32,.965],[.31,.97],[.39,.79],[.36,.49],[.23,.31]][stage];
   p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*.103,y,z)));
   p.ball=p.contactBall={center:p.loc(-.02,y+.045,z+.04),axis:norm(add(p.F,mul(p.up,.42)))};
   p.ballGrip='both';p.receive=stage>=4?['chest',6]:null;p.eventGrip=true;
   roll=(d.yaw<0?-1:1)*[0,0,9,8,3][stage];break;
  }
  // Open palms meet the incoming spiral. Elbows yield before the transfer.
  const k=prep?stage:stage+2;
  if(k===6){p=carry;break}
  p=blendRig(base('catch_chest'),base('runhuman_'+[1,4,7,10,13,16][k]),[.65,.46,.43,.47,.65,.88][k],'gather',{ball:'none'});
  const reach=[.29,.55,.55,.43,.30,.24][k],spread=[.21,.135,.105,.1,.098,.095][k];
  p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*spread,reach,[.27,.41,.41,.36,.32,.28][k])));
  p.ball=null;
  if(!prep){
   p.ball=p.contactBall={center:p.loc(0,reach+.048,k===2?.43:.39),axis:norm(add(p.F,mul(p.up,.18)))};
   p.name='catch_chest';p.ballGrip='both';p.eventGrip=true;p.receive=k>=4?['chest',k===4?4:7]:null;
  }
  break;
 }
 case 'pluck':{
  if(stage===5){p=carry;break}
  const u=[0,0,.16,.52,.86][stage];
  p=blendRig(base('catch_high'),carry,u,'pluck',{ball:'none'});
  pitch=[-27,-48,-45,-24,-7][stage];
  // Reach back over the outside shoulder, then fold to the ribs.
  const target=lerp([-.31,-.095,1.04],[-.19,.34,.16],u);
  p.arms=[armTo(p,0,add(p.hip,target)),armTo(p,1,add(p.hip,lerp([.46,.51,.16],[-.03,.35,.26],u)))];
  p.ballGrip='right';p.eventGrip=true;p.receive=null;
  p.ball={center:add(p.arms[0].hand,[0,0,.09]),axis:norm(lerp([-.17,.93,-.37],[.1,.64,.8],u))};
  // Counter-rotate legs into world space so the lead knee drives forward
  // while the trunk arches backwards.
  const a=pitch*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  const inv=([x,y,z])=>[x,y*cs-z*sn,z*cs+y*sn];
  p.legs=p.legs.map((l,i)=>{
   const foot=i?[[.38,-.6],[.53,-.42],[.58,-.47],[.46,-.64],[.29,-.74]]:[[-.35,-.69],[-.35,-.61],[-.31,-.56],[-.19,-.58],[-.15,-.7]];
   const [knee,ankle]=twoBone(l.hip,add(p.hip,inv([i?.18:-.18,...foot[stage]])),.435,.42,inv([0,1,.15]));
   return {...l,knee,ankle,footTilt:pitch+(i?10:-28),footYaw:0,footBank:0,footFlex:0,contact:false};
  });
  lift=[.09,.42,.36,.14,0][stage];break;
 }
 case 'layout':{
  if(stage===5){p=carry;break}
  const u=[0,0,.15,.7,1][stage];
  p=blendRig(base('catch_chest'),carry,u*.68,'layout',{ball:'none'});
  p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*.085,.22,.96-.66*u)));
  p.ball={center:add(lerp(p.arms[0].hand,p.arms[1].hand,.5),mul(p.up,.07)),axis:p.up};
  p.ballGrip='both';p.eventGrip=true;p.receive=null;
  pitch=[40,68,83,74,32][stage];lift=[.06,.2,.075,0,0][stage];roll=-8*u;break;
 }
 case 'flex':case 'bow':{
  const u=[.04,.58,1,.87,.25][stage];
  p=blendRig(base('model_stand'),base('stance_RB'),d.event==='bow'?u*.84:u*.14,'salute',{ball:'none'});
  const flex=d.event==='flex';
  p.arms=[armTo(p,0,p.loc(-.27,.17,flex?.14+.58*u:.23),false),
   armTo(p,1,p.loc(.29+.14*u,.14,flex?.15+.52*u:.2+.36*u))];
  p.ball={center:add(p.arms[0].hand,mul(p.up,.07)),axis:p.up};p.ballGrip='right';p.eventGrip=true;p.receive=null;
  p.headTurn=flex?24*u:-12*u;break;
 }
 case 'signal':case 'belt':{
  p=base('model_stand');
  const belt=d.event==='belt',u=stage/7;
  const target=(i,xyz)=>({...armTo(p,i,p.loc(...xyz),true),handIntent:'press'});
  if(belt){
   // Reach over the opposite shoulder and pull diagonally to the hip.
   const v=smooth((u-.24)/.57),reach=smooth(u/.24);
   const high=lerp([.31,.23,.18],[-.15,.245,.53],reach);
   p.arms=[target(0,[-.24,.16,.10]),target(1,lerp(high,[.24,.21,.025],v))];
   p.headTurn=-15+28*v;
  }else{
   const swipe=smooth((u-.12)/.34),extend=smooth((u-.49)/.35);
   const hand=lerp([.28,.20,.16],[-.10+.26*swipe,.265,.626],smooth(u/.22));
   p.arms=[armTo(p,0,p.loc(-.21,.21,.15),false),target(1,lerp(hand,d.yaw<0?[-.11,.74,.5]:[.43,.61,.5],extend))];
   p.arms[1].point=extend>.4;p.headTurn=22*extend;p.eventGrip=true;p.ballGrip='right';
   p.ball={center:add(p.arms[0].hand,mul(p.up,.07)),axis:p.up};
  }
  p.name=p.motionName=d.event;p.receive=null;break;
 }
 case 'catchrun':{
  // Running hips and legs throughout; hands travel from the catch envelope
  // into the existing five-point cradle. Last stage is an ordinary carry.
  p={...carry,ball:{...carry.ball}}; const u=[.12,.45,.78,1][stage]??1;
  p=catchHands(p,0,u);if(u>=1){p=carry;break}
  if(u>=.7)p.receive=['chest',7];break;
 }
 case 'jumpcatch':case 'jumpsecure':case 'breakup':{
  const secure=d.event==='jumpsecure',swat=d.event==='breakup',u=[.20,.58,1,.34][stage]??0;
  if(secure&&stage>=3){p=carry;break}
  p=blendRig(stride,base('catch_high'),u,'aerial',{ball:'none'});
  if(secure)p.ball={center:p.loc(0,.28,.78),axis:p.up};
  if(swat){
   p.arms=[armTo(p,0,p.loc(-.12,.28,.91)),armTo(p,1,p.loc(.31,.23,.34))];
  }else p=catchHands(p,1,secure?stage*.18:0);
  // The ankles in catch_high already clear turf. Extra lift is modest and
  // returns to ground at the landing frame, leaving the shadow on field.
  lift=[0,.075,.11,0][stage]??0;
  if(secure&&stage<2){p.receive=null;p.eventGrip=true;p.ballGrip='both'}
  if(secure&&stage===2){p.receive=['high',6]}
  break;
 }
 case 'divecatch':case 'divemiss':{
  const secure=d.event==='divecatch';
  if(stage===4&&secure){p=carry;break}
  if(stage===3&&secure){p=blendRig(base('catch_secure'),carry,.65,'dive_recover',{ball:'target'});p.receive=['chest',8];pitch=24;break}
  p=base('catch_chest'); if(secure)p.ball={center:p.loc(0,.40,.37),axis:p.F};
  p=catchHands(p,0,secure&&stage===2?.7:0);
  // At extension arms project along the long axis of the body, not down
  // through turf. The final frame is ground supported and the ball protected.
  if(stage<2){p.arms=p.arms.map((a,i)=>armTo(p,i,p.loc((i?1:-1)*.10,.22,.87)));if(p.ball){p.ball={center:add(lerp(p.arms[0].hand,p.arms[1].hand,.5),mul(p.up,.058)),axis:p.up};p.receive=null;p.eventGrip=true;p.ballGrip='both'}}
  else if(secure){p.receive=['chest',7]}
  pitch=[34,69,82,82][stage]??82; lift=[.03,.12,0,0][stage]??0;roll=stage>=2?-9:0;break;
 }
 case 'celebrate1':case 'celebrate2':case 'celebrate3':{
  p=base(stage===0?'catch_secure':'td_dance_1');
  p.ball={center:p.loc(-.13,.25,.30),axis:p.up};p.ballGrip='right';
  const variant=Number(d.event.slice(-1)),u=[.22,.87,1,.72][stage]??.72;
  // Keep the football hand under the actual ball geometry. No ball toss
  // or phantom spike: native holder still owns the ball.
  const shoulder=(i,x,y,z)=>add(p.arms[i].shoulder,add(mul(p.X,x),add(mul(p.F,y),mul(p.up,z))));
  const goal=variant===1?shoulder(0,-.12,.13,.43*u):shoulder(0,-.015,.30,-.18);
  const free=variant===1?shoulder(1,.22,.06,-.39):variant===2?shoulder(1,.49*u,.18,.18*u):shoulder(1,.17,.08,.47*u);
  p.arms=[armTo(p,0,goal,false),{...armTo(p,1,free,variant===2),relaxed:variant!==2,handIntent:variant===2?'press':'relax'}];
  p.ball={center:add(p.arms[0].hand,mul(p.up,.075)),axis:p.up};
  p.eventGrip=true;p.name='celebration';p.motionName='celebration';p.receive=null;break;
 }
 default:throw Error('unknown event '+d.event)
 }
 if(!d.ball)p.ball=null;
 return {p,lift,pitch,roll};
}
