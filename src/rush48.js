// One sequence shared by the field renderer, the raster worker and the review page.
// 0-3 kick slide / get-off, 4-6 punch, 7-10 hand fight, 11-19 rush, 20-23 release.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
export const rushKind=label=>label==='SPIN'?'spin':label==='SWIM'?'swim':'bull';
export const rushTime={bull:.74,swim:.58,spin:.68};
export function rushPose(kind,j,def,side=1){
 const set=j<4,punch=j>=4&&j<7,attack=j>=11&&j<20,out=j>=20;
 const u=clamp((j-11)/8),t=ease(u),release=ease((j-19)/4),push=Math.sin(Math.PI*u);
 const power=kind==='bull',spin=kind==='spin',swim=kind==='swim';
 const mode=out?(def?'shed':'recover'):set?(def?'getoff':'set'):punch?'strike':!attack?(def?'rush':'anchor'):def?(power&&j>16?'rip':kind):power?'yield':'anchor';
 const stage=punch?j-4:Math.round(u*3),hand=j>=7&&j<11?(j+(def?1:0))%4:0;
 const load=def?(attack&&power?1:0):set||attack&&power&&j<18?2:0;
 const amount=set||out||attack?2:1,phase=(j*(set?2:1)+(def?4:0))%8;
 const lateral=attack&&!power?(def?-side:side):0;
 const line=[mode,phase,amount,def?1:-1,lateral,stage,set?j:4,56,hand,load,0,Math.max(0,j-19)];
 const turn=def?(spin?360*ease((u-.04)/.92):swim?39*push:17*push):-((power?30:47)*ease((u-.25)/.75)+56*release);
 const yaw=(def?180:0)+side*turn;
 const lane=ease((u-(power?.53:.12))/(power?.47:.88));
 const retreat=(power?.31:.09)*t,advance=ease((u-.44)/.56);
 const x=side*(def?(.98*lane+.14*release):(.11*lane-.08*release));
 const y=(def?.56:-.56)-retreat+(set?(def?.48:-.08)*(1-ease(j/4)):0)-(def?(.63*advance+1.32*release):0);
 const cat=set?(def?'run':'block'):punch?'blockstrike':out?'blockrelease':attack&&def&&!power?'blockrelease':'blockanchor';
 return {line,yaw,x,y,cat,stage:set?j:punch?stage:out?Math.min(2,j-20):attack?Math.min(2,stage):j%3};
}
export function rushDescriptor(profile,kind,j,def,side,yaw){
 const a=rushPose(kind,j,def,side);
 return {...profile,pose:'block_engaged',ball:false,head:0,roll:0,pitch:0,line:a.line,yaw:yaw+a.yaw,trench:{kind,j,def,side}};
}
export function rushStage(S,d,contactAge,contact){
 const remaining=S.shed[d.key]-S.t,kind=rushKind(d.move);
 if(remaining<=0)return Math.min(23,20+Math.floor(-remaining/.06));
 if(!contact)return Math.min(3,Math.floor(S.t/.095));
 if(contactAge<.17)return 4+Math.floor(contactAge/.057);
 if(remaining<=rushTime[kind])return Math.min(19,11+Math.floor((1-remaining/rushTime[kind])*9));
 // A failed first effort never makes it past the blocker.
 const test=contactAge-.32-(+d.key.slice(-1)%3)*.075;
 if(test>=0&&test<.56&&remaining+test>rushTime[kind]+.72){
  return heldStage(kind,test/.56);
 }
 return 7+Math.floor((contactAge-.17)*5.5)%4;
}

export function heldStage(kind,u){
 return 11+Math.round((kind==='spin'?2:kind==='swim'?3:4)*Math.sin(Math.PI*clamp(u)));
}
const matchups={DL0:'LT',DL1:'LG',DL2:'RG',DL3:'RT'};
function bestMove(p){
 const a=p?.posAttrs||{};
 return ['swim','spin','bullRush'].reduce((b,k)=>(a[k]||0)>(a[b]||0)?k:b);
}
// Bind only actual pass assignments. Use the game's own win timer and move.
// Keep both members in the same art family for a full phase.
export function passPairs(S,states,fx,request){
 if(S.kind||!S.call?.startsWith('pass')||!['live','presnap'].includes(S.phase)||S.scrambled)return;
 const pairs=new Map();
 for(const key of ['DL0','DL1','DL2','DL3']){
  const pre=S.phase==="presnap",d=S.ents[key],o=S.ents[(S.olVs||matchups)[key]],end=pre?Infinity:S.shed?.[key];
  if(!d||!o||(!pre&&!Number.isFinite(end))||d.down>0||o.down>0||S.wrap||d.heldUntil>S.t||S.t>end+.24)continue;
  const rd=states.get(key),ro=states.get(o.key);
  if(!rd||!ro||rd.role!=='DL'||ro.role!=='OL')continue;
  const line=rd.line,contact=line?.contact&&line.other===o.key&&ro.line?.other===key;
  const kind=pre?rushKind(bestMove(d.p).toUpperCase()):rushKind(d.move),sgn=(key==='DL0'||key==='DL1'?1:-1)*(kind==='spin'?-1:1),side=sgn*fx;
  const j=pre?0:rushStage(S,d,rd.lineControl?.contactTime||0,contact);
  const group=j>=11?'finish48':'set48',yaw=fx*75;
  const get=(actor,clip)=>request(actor==='def'?d:o,clip,yaw,{mode:'trench',actor,count:clip==='finish48'?13:11,side,kind:clip==='finish48'?kind:'set',priority:clip===group?(j>=11?8:4):3});
  const a=get('off',group),b=get('def',group);
  if(j<11){get('off','finish48');get('def','finish48')}
  if(S.phase!=='live'||S.ball.holder!=='QB'||o.mode!=='block'||S.t<end&&d.mode!=='rush')continue;
  if(contact)rd.engaged48=true;
  if(!contact&&(j>=4&&j<20||j>=20&&!rd.engaged48||j<4&&S.t>1.2))continue;
  if(j>=20&&S.userDef===key&&S.uIn)continue;
  const idx=j>=11?j-11:j,ready=!!(a&&b);
  if(rd.segment48!==group||rd.last48>j+4){rd.segment48=group;rd.ready48=ready}
  if(j<11&&ready)rd.ready48=true;
  rd.last48=j;
  const advanced=ready&&rd.ready48;
  const stopped=j>=11&&j<20&&end-S.t>rushTime[kind];
  const release=ease((j-19)/4);
  const strength=contact?ease((rd.lineControl.contactTime||0)/.12):j>=20?1-release:0;
  const midX=(o.x+d.x)/2,midY=(o.y+d.y)/2;
  for(const [e,def,row] of [[o,false,a],[d,true,b]]){
   const pose=rushPose(kind,j,def,side);
   const target=[midX+pose.y*1.875,midY-pose.x*1.875*fx];
   const x=target[0]-e.x,y=target[1]-e.y,limit=Math.max(1,Math.hypot(x,y)/1.55);
   const offset=[strength*x/limit,strength*y/limit];
   pairs.set(e.key,{...pose,kind,j,stopped,offset,heading:90+pose.yaw*fx,cell:advanced?row.frames[idx]:null});
  }
 }
 return pairs;
}
