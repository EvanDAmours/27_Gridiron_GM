import {contactAction,TACKLE_POSES} from './tackleMotion.js';
import {liveAction,LIVE_POSES} from './liveActions.js';
import {coverageAction,CB_POSES} from './coverageMotion.js';
import {footballAction,FOOTBALL_POSES,footballNames} from './footballMotion.js';
import {anatomicalPelvis} from './pelvis.js';
import {groundDrive,pelvisFrame} from './groundDrive.js';
import {articulatedTrunk} from './bodyRig.js';
import {strideFoot,cutFoot,cutBody,supportHeight} from './footRig.js';
import {referenceBody,referenceArm,recoveryAngles,cervicalMotion,muscleCoordination} from './referenceMotion.js';
// V7 original football rig. Coordinates in metres: +Y forward, +Z up, +X athlete left.
// All poses use fixed-length limbs, independent of uniform/skin/accessory selection.
export const V=(x=0,y=0,z=0)=>[x,y,z];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const len=a=>a.length===3?Math.hypot(a[0],a[1],a[2]):Math.hypot(...a);
export const norm=a=>mul(a,1/(len(a)||1));
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t));
export const deg=a=>a*Math.PI/180;
const sdir=(a)=>[0,Math.sin(deg(a)),-Math.cos(deg(a))];
const offset=(p,x,y,z)=>add(p,[x,y,z]);
// Two-bone IK: exact segment lengths, knee bends toward the forward vector.
export function twoBone(a,end,upper,lower,pole){
 let d=sub(end,a),l=Math.min(len(d),upper+lower-.003),axis=norm(d),p=norm(sub(pole,mul(axis,dot(pole,axis))));
 l=Math.max(l,Math.abs(upper-lower)+.003);const k=(upper*upper-lower*lower+l*l)/(2*l),h=Math.sqrt(Math.max(0,upper*upper-k*k));
 return [add(a,add(mul(axis,k),mul(p,h))),add(a,mul(axis,l))];
}
const runKey=[
 // near/far hip and absolute shin angles, upper arms and absolute forearm directions.
 [52,10,-34,-109, -55,10, 38,125],
 [10,-17,-23,-121, -26,58, 32,126],
 [-36,-43,53,-76, 42,129,-48,25],
 [-34,-109,52,10, 38,125,-55,10],
 [-23,-121,10,-17, 32,126,-26,58],
 [53,-76,-36,-43, -48,25,42,129]
];
// Pose IDs are intentionally compatible with the game's existing naming for the proof.
const strideNames=(ball=false)=>Array.from({length:12},(_,i)=>(ball?'stride_ball_':'stride_')+(i+1));
const flowNames=(ball=false)=>Array.from({length:24},(_,i)=>(ball?'runhuman_ball_':'runhuman_')+(i+1));
const profileNames=(profile,ball=false)=>Array.from({length:24},(_,i)=>profile+(ball?'_ball_':'_')+(i+1));
const oldFlowNames=(ball=false)=>Array.from({length:16},(_,i)=>(ball?'runflow_ball_':'runflow_')+(i+1));
const cutNames=(dir,ball=false)=>Array.from({length:4},(_,i)=>(ball?'cut_ball_':'cut_')+dir+'_'+(i+1));
export const POSES=[...strideNames(),...strideNames(true),...flowNames(),...flowNames(true),...profileNames('runjog'),...profileNames('runjog',true),...profileNames('runaccel'),...profileNames('runaccel',true),...profileNames('runsprint'),...profileNames('runsprint',true),...oldFlowNames(),...oldFlowNames(true),...cutNames('left'),...cutNames('right'),...cutNames('left',true),...cutNames('right',true),'stance_WR','stance_QB','stance_RB','stance_OL','stance_LB','stance_DB','stance_TE','stance_DL','backpedal_1','backpedal_2','backpedal_3','backpedal_4','drop_1','drop_2','drop_3','drop_4','run_1','run_2','run_3','run_4','run_5','run_6','run_ball_1','run_ball_2','run_ball_3','run_ball_4','run_ball_5','run_ball_6','throw_set','throw_windup','throw_release','catch_chest','catch_high','catch_secure','block_engaged','td_dance_1','model_stand'];
export const CLIPS={ready:['stance_WR'],sprint:flowNames(),carry:flowNames(true),cutLeft:cutNames('left'),cutRight:cutNames('right'),cutBallLeft:cutNames('left',true),cutBallRight:cutNames('right',true),throw:['throw_set','throw_set','throw_windup','throw_windup','throw_release','throw_release'],catch:['run_1','run_2','catch_high','catch_high','catch_secure','run_ball_2'],backpedal:['backpedal_1','backpedal_2','backpedal_3','backpedal_4'],drop:['drop_1','drop_2','drop_3','drop_4','throw_set'],block:['stance_OL','block_engaged'],celebration:['td_dance_1']};
function baseRig(name='stance_WR',build='balanced',{stridePhase,activity=null,role='WR'}={}){
 const power=build==='power',lean=build==='lean',side=activity?.kind?.startsWith('side_'),width=side?(power?1.38:lean?1.00:1.12):(power?1.28:lean?1.025:1.115),bulk=side?(power?1.38:lean?1.015:1.105):(power?1.275:lean?1.045:1.10);
 let hip=[0,0,.96],tilt=15,twist=0,headTurn=0,stance=name.startsWith('stance'),run=/^(run_|stride_|runflow_|runhuman_|runjog_|runaccel_|runsprint_)/.test(name),cut=/^(cut_|routecut_|hipturn_)/.test(name),carry=/^(run_ball_|stride_ball_|runflow_ball_|runhuman_ball_|runjog_ball_|runaccel_ball_|runsprint_ball_|cut_ball_|routecut_ball_|brakestep_ball_)/.test(name),drop=/^drop_/.test(name),backpedal=/^(backpedal_|backfluid_)/.test(name),withBall=carry||drop||['throw_set','throw_windup','catch_secure','stance_RB','stance_QB'].includes(name),ballMode='chest';
 let legTargets=[[-.16,.19,.105],[.16,-.20,.105]],armTargets,runData=null,air=0,feet=null,phase=0,cutStage=-1,cutDir=0,lateralLean=0,runIntensity=1,accel=0,groundMotion=null,football=coverageAction(name,build)||footballAction(name,build),live=liveAction(name)||contactAction(name,role);
 if(live){
  hip=live.hip.slice();tilt=live.tilt;twist=live.twist;headTurn=live.head;withBall=live.ball;ballMode=live.kind==='qb_throw'?'throw':'chest';
  legTargets=live.feet;
  feet=live.feet.map((target,i)=>{const f={footTilt:i===0?-(live.heel||0):0,footYaw:i===0?-8:9,footFlex:i===0?(live.heel||0)*.45:0,footBank:0,contact:i!==0||!(live.lift>.003)};return {...f,target:[target[0],target[1],supportHeight(f)+(i===0?live.lift||0:0)]}});
 }
 else if(run){
  const n=Number(name.split('_').at(-1))-1,count=/^(runhuman|runjog|runaccel|runsprint)_/.test(name)?24:name.startsWith('runflow_')?16:name.startsWith('stride_')?12:6;
  phase=Number.isFinite(stridePhase)?((stridePhase%1)+1)%1:Math.max(0,n)/count;
  // The opposite limb passes through the complementary half cycle.
  accel=name.startsWith('runaccel_')?1:0;const intensity=runIntensity=name.startsWith('runjog_')?.72:accel?.88:name.startsWith('runsprint_')?1.10:1;
  feet=[strideFoot(phase,-1,build,intensity,accel),strideFoot(phase+.5,1,build,intensity,accel)];
  const body=referenceBody(phase,intensity,accel,build,role);
  runData=[0,0,0,0,referenceArm(phase,intensity,accel,build,role),referenceArm(phase+.5,intensity,accel,build,role)];
  // The user's original sprites carry the shoulder line well ahead of the
  // hips, not an upright torso. Keep the helmet independently level.
  tilt=body.lean;groundMotion=groundDrive(phase,build,intensity,width,accel,role);hip=[groundMotion.hip[0],groundMotion.hip[1],groundMotion.hip[2]+.041];
  twist=body.twist;lateralLean=body.lateral;headTurn=-twist*.94;ballMode='carry';
 }
 else if(football){
  hip=[football.hip[0],football.hip[1],football.hip[2]+.060];tilt=football.tilt;twist=football.twist||0;lateralLean=football.lateral||0;headTurn=football.headTurn||-twist*.75;
  feet=football.feet;cutDir=football.dir;cutStage=football.kind==='cut'?Math.min(3,Math.floor(football.progress*4)):-1;
  withBall=carry||football.ball;ballMode='carry';
 }
 else if(cut){
  cutStage=Math.max(0,Math.min(3,Number(name.at(-1))-1));cutDir=name.includes('left')?1:-1;
  const def=cutBody(cutStage);hip=[cutDir*.015,0,def.hip+.060];tilt=def.tilt;twist=cutDir*def.twist;lateralLean=cutDir*def.lean;
  feet=[cutFoot(cutStage,cutDir,-1,build),cutFoot(cutStage,cutDir,1,build)];ballMode='carry';
 }
 else if(drop||backpedal){const phase=Number(name.at(-1))-1;hip=[0,0,drop?.91:.87];tilt=drop?7:13;twist=drop?18:0;headTurn=drop?-9:0;const step=[[-.22,.22,.105],[.10,-.34,.18],[-.34,.10,.18],[.22,-.22,.105]][phase];const reverse=phase>1;legTargets=[[-.225,step[0],reverse?step[2]:.105],[.225,step[1],reverse?.105:step[2]]]}
 else if(name==='stance_WR'){hip=[0,0,.84];tilt=27;legTargets=[[-.20,-.33,.105],[.20,.27,.105]]}
 else if(name==='stance_RB'){hip=[0,0,.86];tilt=17;legTargets=[[-.23,-.15,.105],[.23,.19,.105]];withBall=false}
 else if(name==='stance_QB'){hip=[0,0,.91];tilt=7;twist=23;headTurn=-13;legTargets=[[-.25,-.10,.105],[.25,.13,.105]]}
 else if(name==='throw_set'){hip=[0,0,.95];tilt=4;twist=20;headTurn=-10;legTargets=[[-.24,-.12,.105],[.25,.17,.105]]}
 else if(name==='stance_OL'){hip=[0,-.09,.76];tilt=81;legTargets=[[-.27,-.39,.105],[.27,-.02,.105]]}
 else if(name==='stance_LB'){hip=[0,-.035,.875];tilt=18;legTargets=[[-.25,.08,.105],[.25,-.08,.105]]}
 else if(name==='stance_DB'){hip=[0,-.02,.82];tilt=25;legTargets=[[-.23,-.25,.105],[.23,.19,.105]]}
 else if(name==='stance_TE'){hip=[0,-.07,.765];tilt=79;legTargets=[[-.24,-.43,.105],[.22,-.025,.105]]}
 else if(name==='stance_DL'){hip=[0,-.10,.74];tilt=85;legTargets=[[-.27,-.39,.105],[.27,-.31,.105]]}
 else if(name==='throw_windup'){hip=[0,0,.98];tilt=-4;twist=24;headTurn=-12;legTargets=[[-.23,-.37,.105],[.23,.16,.105]];ballMode='throw'}
 else if(name==='throw_release'){hip=[0,.05,.94];tilt=15;twist=-16;headTurn=9;legTargets=[[-.20,-.30,.105],[.20,.34,.105]]}
 else if(name==='catch_chest'||name==='catch_secure'){hip=[0,0,.96];tilt=5;legTargets=[[-.18,.18,.105],[.18,-.27,.105]]}
 else if(name==='catch_high'){hip=[0,0,.98];tilt=6;legTargets=[[-.19,-.48,.25],[.19,.41,.24]];air=.13;}
 else if(name==='block_engaged'){hip=[0,-.035,.86];tilt=32;legTargets=[[-.25,.32,.105],[.25,-.28,.105]]}
 else if(name==='model_stand'){hip=[0,0,1.025];tilt=1;legTargets=[[-.163*width,-.012,.105],[.163*width,.025,.105]]}
 else if(name==='td_dance_1'){hip=[0,0,1.00];tilt=-3;legTargets=[[-.25,.015,.105],[.25,-.015,.105]]}
 // V11: controlled weight transfer with stationary foot targets. Not canvas translation.
 let act=activity,handShift=[[0,0,0],[0,0,0]],walk=act?.kind==='walk',breath=0;
 if(act){
  const ph=act.phase*2*Math.PI,c=Math.cos(ph),sn=Math.sin(ph),c2=Math.cos(2*ph);
  if(act.kind==='ready'||act.kind==='idle'){
   // Natural respiratory movement: stable base, nearly imperceptible chest
   // rise and expansion. No lateral dancing or twice-per-cycle knee pumping.
   const low=['stance_OL','stance_DL','stance_TE'].includes(name),pocket=name==='throw_set';
   const q=((act.phase%1)+1)%1,inhale=q<.42?q/.42:1-(q-.42)/.58;
   breath=inhale*inhale*(3-2*inhale);
   hip[2]+=(low?.001:.002)*breath;tilt+=(low?.26:.50)*breath;twist+=.35*sn;
   // Only the QB scanning from his pocket noticeably looks around. Ready
   // athletes watch the ball/assignment, not a periodic side-to-side dance.
   headTurn+=pocket?10*sn:(name==='stance_QB'?2.5:1.5)*sn;
   lateralLean=.25*sn;
   for(let i=0;i<2;i++)handShift[i]=[0,low?0:.004*breath,low?0:.004*breath];
  }else if(act.kind==='line'){
   const m=act.mode,front=['drive','rush','bull','getoff','drive_set','assist','split','shed'].includes(m),anchor=['anchor','set','yield','resist','recover'].includes(m),turn=m==='swim'||m==='spin',q=act.phase*2*Math.PI,releasing=m==='recover'||m==='shed',release=releasing?(act.exit+1)/6:0;
   // Low hips, wide base, chest engaged. Short kick-slides and drive steps
   // share the same articulated pelvis; no bouncing of the entire body.
   hip=[act.lateral*.026*Math.cos(q)+act.combo*.024,front?.018:-.040,front?.835:anchor?.851:.844];
   if(act.load===2){hip[1]-=.06;hip[2]-=.046}if(act.load===1){hip[1]+=.035;hip[2]-=.016}if(releasing){hip[2]+=.05*release;hip[1]+=.025*release}
   tilt=front?(m==='bull'?43:m==='assist'?34:m==='split'?27:31):anchor?(m==='set'?16:22):m==='strike'?29:31;
   tilt+=act.load===2?-7:act.load===1?4:0;if(releasing)tilt+=m==='recover'?-9*release:8*release;
   twist=turn?(m==='swim'?-15:22)*Math.sin((act.stage+1)*Math.PI/5):act.amount?2.0*Math.cos(q):0;
   twist+=act.combo*8+(act.hand===1?-5:act.hand===3?5:0);lateralLean=act.lateral*3.0+act.combo*5;headTurn=-twist*.55;
   const W=(power?.255:.22)+(act.load===2?.035:0),step=(act.amount===2?.16:act.amount===1?.085:0)*(act.load===2?1.35:1);
   feet=[-1,1].map((side,i)=>{
    const u=((act.phase+i*.5)%1+1)%1,contact=step===0||u<.70,v=contact?u/.70:(u-.70)/.30,shift=step?(contact?step*(.5-v):step*(-.5+v)):0;
    const lift=contact?0:.047*Math.sin(Math.PI*v),dir=act.load===2?-1:act.dir,lead=i===0?.17:-.19;
    const f={footTilt:contact&&front?-12*Math.sin(Math.PI*v):contact&&act.load===2?8*Math.sin(Math.PI*v):0,footFlex:contact&&front?10*Math.sin(Math.PI*v):0,footYaw:side*10,footBank:0,contact};
    f.target=[side*W+act.lateral*shift*.65,lead+dir*shift+(act.load===2&&i===1?-.10:0),supportHeight(f)+lift];return f;
   });
  }else if(act.kind==='side_seat'){
   hip=[0,-.04,.575];tilt=act.variant?12:8;twist=act.stance===1?7:-3;headTurn=3;
   legTargets=[[-.19*width,.36,.105],[.19*width,.38,.105]];
  }else if(act.kind==='side_stand'){
   hip=[(act.stance===1?.027:-.018),0,1.00-(power?.015:0)];tilt=act.stance===3?6:2+act.variant*.7;twist=act.stance===2?8:act.variant?3:-3;headTurn=act.variant?5:-5;
   legTargets=[[-.17*width,-.04,.105],[.17*width,act.stance===3?.20:.095,.105]];
  }else if(act.kind==='block'){
   // Re-chamber, punch, sustain contact and re-establish staggered base.
   const push=(1+Math.cos(ph))/2,shift=Math.sin(ph);
   hip[0]=.028*shift;hip[1]=-.045+.052*push;hip[2]=.82-.022*push;
   tilt=26+12*push;twist=5*shift;lateralLean=4*shift;headTurn=-3*shift;
   const lead=.255;
   legTargets=[[-.255,lead,.105],[.255,-.24,.105]];
   // Rear cleat rolls during drive, then settles. Keep the lead foot on turf.
   feet=[{footTilt:0,footYaw:-9,footBank:0,footFlex:0,contact:true,target:[-.255,lead,.092]},
         {footTilt:-22*push,footYaw:12,footBank:2*shift,footFlex:14*push,contact:true}];
   feet[1].target=[.255,-.20-.06*push,supportHeight(feet[1])];feet[0].target[2]=supportHeight(feet[0]);
   handShift=[[-.026*shift,-.195*(1-push),-.055*(1-push)],[.026*shift,-.195*(1-push),-.055*(1-push)]];
  }else if(walk){
   // Shorter step and upright recovery walk with real rolling soles.
   hip=[.017*sn,0,.957+.009*c2];tilt=6+3*c;twist=5*sn;lateralLean=2*sn;
   feet=[-1,1].map((side,i)=>{
    const q=(act.phase+i*.5)%1,base=strideFoot(q,side,build),inStance=q<.62;
    let y,clr,pitch,flex;
    if(inStance){let u=q/.62;y=.205-.410*u;clr=0;pitch=11*(1-u)-23*u*u;flex=16*u*u;}
    else {let u=(q-.62)/.38;y=-.205+.410*(u*u*(3-2*u));clr=.11*Math.sin(Math.PI*u);pitch=-23+34*u;flex=16*(1-u);}
    const f={footTilt:pitch,footYaw:side*8,footBank:0,footFlex:flex,contact:inStance};
    f.target=[side*.13,y,supportHeight(f)+clr];return f;
   });
   legTargets=[[-.13,0,.105],[.13,0,.105]];
  }
 }
 hip[2]-=run?.041:.060;
 // Keep real ankle targets achievable with fixed bone lengths (no leg stretching).
 if(feet&&!run){for(let i=0;i<2;i++){const target=feet[i].target,dx=target[0]-(hip[0]+(i===0?-1:1)*.103*width),dy=target[1]-hip[1],maxZ=target[2]+Math.sqrt(Math.max(.01,.843**2-dx*dx-dy*dy));hip[2]=Math.min(hip[2],maxZ)}}

 // torso basis and collar. Rotation about torso's Z gives shoulder/hip counterrotation.
 const up=norm([Math.sin(deg(lateralLean)),Math.sin(deg(tilt)),Math.cos(deg(tilt))*Math.cos(deg(lateralLean))]),baseF=norm([0,up[2],-up[1]]),baseX=norm(cross(baseF,up));
 const X=add(mul(baseX,Math.cos(deg(twist))),mul(baseF,Math.sin(deg(twist)))),F=add(mul(baseF,Math.cos(deg(twist))),mul(baseX,-Math.sin(deg(twist))));
 // True pelvic/sacral frame shared by the planted-leg solver and mesh.
 // The femoral heads still rotate inside this frame, not around the waist.
 const pelvic=run?pelvisFrame(phase,tilt,twist):anatomicalPelvis(phase,tilt,twist,{cut,lateralLean});
 const {HU,HX,HF}=pelvic,root=hip.slice();
 const trunk=articulatedTrunk({root,HU,HX,HF,X,F,up,width,breath,tilt,twist,phase,run,cut,accel,activity:act,name});
 const loc=trunk.loc,neck=loc(0,.008,.51),shoulders=[trunk.shoulder(0),trunk.shoulder(1)];
 let head=loc(0,.007,.661),headAxis=null,neckPath=null;
 if(run){
  const cm=cervicalMotion(phase,runIntensity,tilt,root[2],accel);
  const cervical=norm([Math.sin(deg(cm.roll)),Math.sin(deg(cm.neckPitch)),Math.cos(deg(cm.neckPitch))]);
  headAxis=norm([Math.sin(deg(cm.roll*.5)),Math.sin(deg(cm.headPitch)),Math.cos(deg(cm.headPitch))]);
  const base=loc(0,-.003,.493),joint=add(base,mul(cervical,.083)),chinForward=norm([0,headAxis[2],-headAxis[1]]);
  // The visible skin collar follows a real cervical link up to the skull
  // base. Compact connection, slight forward head position, no exposed stalk.
  head=add(add(joint,mul(headAxis,.075)),mul(chinForward,.038));
  neckPath=[base,joint];
 }
 const hips=[add(hip,mul(HX,-.103*width)),add(hip,mul(HX,.103*width))];
 let legs=[];
 for(let i=0;i<2;i++){const link=hips[i],side=i===0?-1:1;let knee,ankle,foot;
  if(feet){
   foot={...feet[i],target:feet[i].target.slice()};if(run){foot.load=foot.contact?groundMotion.load:0;foot.drive=foot.contact?groundMotion.drive:0;}const pole=[side*(cut?.12:.035),1,0];
   [knee,ankle]=twoBone(link,foot.target,.435,.420,pole);
   if(run&&!foot.contact&&foot.jointBlend>0){
    const authored=foot.footTilt;
    // With a folded shin, absolute toe pitch is anatomically meaningless.
    // Solve toe direction from the tibia and relative ankle flex, iterating
    // clearance because rotating the shoe also changes its lowest point.
    for(let j=0;j<12;j++){
     const tibia=Math.atan2(knee[2]-ankle[2],knee[1]-ankle[1])*180/Math.PI;
     const desired=Math.max(-152,Math.min(32,tibia-foot.ankleAngle));
     const pitch=authored+(desired-authored)*foot.jointBlend;
     foot.footTilt+=(pitch-foot.footTilt)*.68;
     foot.target[2]=supportHeight(foot)+foot.clearance;
     [knee,ankle]=twoBone(link,foot.target,.435,.420,pole);
    }
   }
   if(run&&!foot.contact){
    const rec=recoveryAngles(foot.phase,runIntensity,accel,build);
    // Deliberate flexion at the knee before the thigh swings forward.
    // Blend an anatomical FK swing endpoint with the existing IK trajectory
    // only in the airborne interval. Stance rocker/contact is unchanged.
    const desired=add(link,add(mul(sdir(rec.thigh),.435),mul(sdir(rec.thigh-rec.flex),.420)));
    desired[0]=foot.target[0];
    const driven=lerp(ankle,desired,rec.weight);
    foot.target=driven.slice();
    [knee,ankle]=twoBone(link,foot.target,.435,.420,pole);
    for(let j=0;j<8;j++){
     const tibia=Math.atan2(knee[2]-ankle[2],knee[1]-ankle[1])*180/Math.PI;
     const targetPitch=Math.max(-173,Math.min(32,tibia-foot.ankleAngle));
     foot.footTilt += .76*(targetPitch-foot.footTilt)*rec.weight;
     foot.target[2]=Math.max(driven[2],supportHeight(foot)+foot.clearance*(1-rec.weight));
     [knee,ankle]=twoBone(link,foot.target,.435,.420,pole);
    }
    foot.hamstring=rec.hamstring*rec.weight;
    foot.clearance=Math.max(0,ankle[2]-supportHeight(foot));
   }
  }
  else {foot={footTilt:0,footYaw:side*(name==='model_stand'?6:12),footBank:0,footFlex:0,contact:null};[knee,ankle]=twoBone(link,legTargets[i],.435,.420,[side*.06,1,0]);}
  if(run){foot.muscles=muscleCoordination(foot.phase,runIntensity,accel,foot.contact,foot.load,foot.drive)}
  legs.push({hip:link,knee,ankle,...foot});
 }
 // Authoritative contact plane uses exactly the cleat geometry including flex,
 // roll and studs. For running/cuts the airborne frame retains real clearance.
 let ground=Math.min(...legs.map(l=>l.ankle[2]-supportHeight(l)));
 let dz=feet?(ground<0?-ground:0):air-ground;
 const move=p=>offset(p,0,0,dz);
 hip=move(hip);for(const l of legs){l.hip=move(l.hip);l.knee=move(l.knee);l.ankle=move(l.ankle)}
 const sh=shoulders.map(move),arm=[];
 const target=(i,p,upper=.315,lower=.275)=>{const pole=add(mul(X,i===0?-1:1),mul(F,-.25));return twoBone(sh[i],move(add(p,handShift[i])),upper,lower,pole)};
 const p=(x,y,z)=>loc(x,y,z);
 for(let i=0;i<2;i++){let elbow,hand;const sign=i?1:-1;
  if(live){
   const goal=move(p(...live.hands[i])),throwing=live.kind==='qb_throw'&&i===0,early=throwing&&live.u<.23;
   const pole=early?add(mul(X,-.88),add(mul(F,-.65),mul(up,.10))):throwing&&live.u<.5?add(mul(X,-.65),add(mul(F,-.15),mul(up,.36))):add(mul(X,sign*.90),add(mul(F,-.25),mul(up,-.25)));
   [elbow,hand]=twoBone(sh[i],goal,.315,.275,pole);
  }
  else if(act?.kind==='side_seat'){[elbow,hand]=twoBone(sh[i],move([sign*.16,.29,.56]),.315,.275,[sign*.85,-.25,-.1])}
  else if(act?.kind==='side_stand'){
   let goal=[sign*(i===0?.32:.29),i===0?.05:.11,i===0?-.16:-.13];
   if(!(act.carry&&i===0)){
    if(act.stance===1)goal=[sign*.19,.09,.075];
    else if(act.stance===2)goal=[-sign*.08,.22,i===0?.28:.24];
    else if(act.stance===3&&i===1)goal=[.16,.16,.18];
   }
   [elbow,hand]=target(i,p(...goal));
  }
  else if(walk){const q=act.phase*2*Math.PI+i*Math.PI,sw=.105*Math.sin(q);
   if(act.ball&&i===0){[elbow,hand]=target(i,p(-.19,.205,.14))}
   else [elbow,hand]=target(i,p(sign*.27,.105+sw,-.06+Math.abs(sw)*.45));
  }
  else if(football){
   const q=football.progress*2*Math.PI+i*Math.PI;
   if(football.hands){const h=football.hands[i];[elbow,hand]=target(i,p(...h))}
   else if(carry&&i===0){[elbow,hand]=target(i,p(-.185,.17,.18))}
   else {
    const spread=football.armSpread||.035,br=football.kind==='brake',bp=football.kind==='backpedal',shuf=football.kind==='shuffle';
    const forward=bp?.28+.05*Math.cos(q):shuf?.245+.035*Math.sin(q):br?.18+.09*Math.sin(Math.PI*football.progress):.17+(i===(cutDir>0?1:0)?-.06:.10)*Math.sin(Math.PI*football.progress);
    [elbow,hand]=target(i,p(sign*(.238+spread),forward,bp?.17:br?.085+.055*Math.sin(Math.PI*football.progress):.10));
   }
  }
  else if(cut){if(carry&&i===0){[elbow,hand]=target(i,p(-.19,.205,.14))}else{const inside=i===(cutDir>0?1:0),swing=inside?-.06:.19;[elbow,hand]=target(i,p(sign*(.255+(inside?.015:.045)),swing,.11+(cutStage===2?.035:0)))}}
  else if(run&&!carry){const [ua,fa]=runData[4+i],q=2*Math.PI*(phase+i*.5),across=.045+.017*Math.sin(q-.4),inward=-.060-.032*Math.sin(q+.3);
   elbow=add(sh[i],mul(norm(add(sdir(ua),mul(X,sign*across))),.315));
   hand=add(elbow,mul(norm(add(sdir(fa),mul(X,sign*inward))),.275))
  }
  else if(carry&&i===0){[elbow,hand]=target(i,p(-.183,role==='RB'?.175:.155,role==='RB'?.185:.15))}
  else if(carry){const [ua,fa]=runData[5],q=2*Math.PI*(phase+.5);elbow=add(sh[i],mul(norm(add(sdir(ua),mul(X,sign*(.045+.017*Math.sin(q-.4))))),.315));hand=add(elbow,mul(norm(add(sdir(fa),mul(X,-sign*(.060+.032*Math.sin(q+.3))))),.275))}
  else if(name==='stance_QB'){[elbow,hand]=target(i,p(sign*.136,.32,i===0?.285:.30))}
  else if(name==='throw_set'||drop){[elbow,hand]=target(i,p(sign*.133,.32,.30))}
  else if(name==='throw_windup'){if(i===0){elbow=add(sh[i],mul(norm(add(mul(X,-.61),add(mul(F,-.72),mul(up,.12)))),.315));hand=add(elbow,mul(norm(add(mul(up,.91),add(mul(F,.12),mul(X,.24)))),.275))}else [elbow,hand]=target(i,p(.37,.39,.49))}
  else if(name==='throw_release'){if(i===0){elbow=add(sh[i],mul(norm([-.13,.96,.22]),.315));hand=add(elbow,mul(norm([.08,.97,-.22]),.275))}else [elbow,hand]=target(i,p(.12,.20,.19))}
  else if(name==='catch_high'){[elbow,hand]=target(i,p(sign*.213,.31,.855))}
  else if(name==='catch_chest'||name==='catch_secure'){[elbow,hand]=target(i,p(sign*.065,.37,.32))}
  else if(name==='stance_OL'||name==='stance_TE'){[elbow,hand]=i===0?twoBone(sh[i],move([-.27,.32,.14]),.315,.275,[-1,-.1,0]):twoBone(sh[i],move([.25,.19,.43]),.315,.275,[1,-.1,0])}
  else if(name==='stance_DL'){[elbow,hand]=twoBone(sh[i],move([sign*.25,.34,.14]),.315,.275,[sign*.7,-.2,-.05])}
  else if(backpedal){[elbow,hand]=target(i,p(sign*.20,.34,.20))}
  else if(name==='stance_DB'){[elbow,hand]=target(i,p(sign*.28,.24,.02))}
  else if(name==='block_engaged'){[elbow,hand]=target(i,p(sign*.24,.50,.40))}
  else if(name==='model_stand'){[elbow,hand]=act?.ball&&i===0?target(i,p(-.19,.205,.14)):target(i,p(sign*.33,.065,-.17))}
 else if(name==='td_dance_1'){[elbow,hand]=target(i,p(sign*.50,.18,.64))}
  else if(name==='stance_LB'){[elbow,hand]=target(i,p(sign*.21,.36,.215))}
  else if(name==='stance_WR'){[elbow,hand]=target(i,p(sign*.265,.235,-.04))}
  else if(name==='stance_RB'){[elbow,hand]=target(i,p(sign*.255,.32,.02))}
  else {[elbow,hand]=target(i,p(sign*.265,.24,.085))}
  arm.push({shoulder:sh[i],elbow,hand,handIntent:live?(live.palm==='throw'&&i===0?'throw':live.palm==='press'?'press':live.palm==='wrap'?'wrap':live.ball?'ball':'relax'):null,wristFlex:run&&!(carry&&i===0)?runData[4+i][2]:0,relaxed:!!live&&!live.ball&&live.palm==='relax'||name.startsWith('cb_')||run&&!(carry&&i===0),activation:run?(.22+.15*accel+.12*Math.abs(Math.sin((phase+i*.5)*2*Math.PI))):1,side:i===0?'right':'left',open:!!live&&(live.palm==='throw'&&i===0||live.palm==='press')||!!football&&!carry&&!name.startsWith('cb_')||name==='catch_high'||name==='catch_chest'||name==='td_dance_1'||name==='throw_release'||name==='block_engaged'||name==='stance_WR'||name==='stance_LB'||name==='stance_QB'||name==='stance_DB'||name==='stance_TE'||name==='stance_DL'||backpedal||cut});
 }
 if(act?.ball){withBall=true;ballMode='carry'}
 let ball=null;
 if(withBall){if(ballMode==='throw')ball={center:offset(arm[0].hand,0,.015,.045),axis:norm([-.05,.95,.23])};
 else if(ballMode==='carry')ball={center:add(lerp(arm[0].hand,add(hip,[0,.10,.31]),.23),add(mul(X,-.032),mul(F,.015))),axis:norm([-.08,.62,.40])};
 else ball={center:add(add(lerp(arm[0].hand,arm[1].hand,.5),mul(F,.024)),mul(up,.053)),axis:up}}
 return {name,build,width,bulk,ballGrip:carry||live?.kind==='qb_throw'?'right':live?.ball?'both':undefined,hip,up,X,F,HU,HX,HF,loc:(x,y,z)=>move(loc(x,y,z)),spineSection:z=>{const q=trunk.section(z);return {...q,C:move(q.C)}},pelvicPitch:pelvic.pitch,head:move(head),neck:move(neck),headAxis,neckPath:neckPath?.map(move),headTurn,headUpright:run?.72:.62,arms:arm,legs,ball,air,stridePhase:phase,accelerationDrive:accel,cutStage,cutDir,groundMotion};
}

// V11 motion IDs: stand/base action remains available for legacy calls.
// Interpolation is skeletal and then solved with fixed-length bone IK;
// the renderer never crossfades two flattened player images.
const roles=['WR','QB','RB','OL','LB','DB','TE','DL'];
const names=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+'_'+(i+1));
export const FLUID_POSES=[...roles.flatMap(r=>names('ready_'+r,8)),...names('idle',8),...names('hold',8),...names('pocket',8),...names('dropfluid',8),...names('backfluid',8),...names('engage',8),...names('walk',12),...names('walk_ball',12),...roles.flatMap(r=>names('launch_'+r,4)),...names('brake',5),...names('brake_ball',5),...names('unblock',5),...names('passload',5),...names('passfollow',6),...names('secure_high',5),...names('secure_chest',5),...names('handoff',5)];
POSES.push(...FLUID_POSES,...FOOTBALL_POSES,...CB_POSES,...LIVE_POSES,...TACKLE_POSES);
Object.assign(CLIPS,{
 qbThrowLive:names('qb_throw',18),qbExchangeLive:names('qb_exchange',10),qbRecoverLive:names('qb_recover',12),qbScanLive:names('qb_scan',12),wrPresnap:names('wr_presnap',12),dbPresnap:names('db_presnap',12),qbPresnap:names('qb_presnap',12),
 routeLeft:footballNames('routecut_left'),routeRight:footballNames('routecut_right'),routeBallLeft:footballNames('routecut_ball_left'),routeBallRight:footballNames('routecut_ball_right'),hipOpenLeft:footballNames('hipturn_left'),hipOpenRight:footballNames('hipturn_right'),shuffleLeft:footballNames('shuffle_left',12),shuffleRight:footballNames('shuffle_right',12),quickBrake:footballNames('brakestep'),quickBrakeBall:footballNames('brakestep_ball'),
 jog:profileNames('runjog'),jogCarry:profileNames('runjog',true),acceleration:profileNames('runaccel'),accelerationCarry:profileNames('runaccel',true),fullSprint:profileNames('runsprint'),fullSprintCarry:profileNames('runsprint',true),
 idle:names('idle',8),hold:names('hold',8),pocket:names('pocket',8),drop:names('dropfluid',8),backpedal:names('backfluid',8),ready:names('ready_WR',8),block:names('engage',8),walk:names('walk',12),walkBall:names('walk_ball',12),
 launch:names('launch_WR',4),brake:names('brake',5),brakeBall:names('brake_ball',5),blockRecovery:names('unblock',5),
 throw:['throw_set',...names('passload',5),...names('passfollow',6),...names('idle',4)],catchHigh:['catch_high',...names('secure_high',5),...flowNames(true).slice(0,5)],catchChest:['catch_chest',...names('secure_chest',5),...flowNames(true).slice(0,5)]
});
const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth01=x=>{x=clamp01(x);return x*x*(3-2*x)};
export function blendRig(a,b,t,name,{ball='auto'}={}){
 t=clamp01(t);const L=(x,y)=>lerp(x,y,t),N=(x,y)=>norm(L(x,y)),scalar=(x,y)=>x+(y-x)*t;
 const hip=L(a.hip,b.hip),up=N(a.up,b.up),X=norm(sub(N(a.X,b.X),mul(up,dot(N(a.X,b.X),up)))),F=norm(cross(up,X)),
 HU=N(a.HU,b.HU),HX=norm(sub(N(a.HX,b.HX),mul(HU,dot(N(a.HX,b.HX),HU)))),HF=norm(cross(HU,HX));
 const loc=(x,y,z)=>L(a.loc(x,y,z),b.loc(x,y,z));
 const legs=a.legs.map((l,i)=>{
  const r=b.legs[i],link=L(l.hip,r.hip),footTilt=scalar(l.footTilt,r.footTilt),footYaw=scalar(l.footYaw,r.footYaw),footBank=scalar(l.footBank||0,r.footBank||0),footFlex=scalar(l.footFlex||0,r.footFlex||0);
  const f={footTilt,footYaw,footBank,footFlex},clearance=scalar(Math.max(0,l.ankle[2]-supportHeight(l)),Math.max(0,r.ankle[2]-supportHeight(r))),end=L(l.ankle,r.ankle);
  end[2]=supportHeight(f)+clearance;
  const pole=L(sub(l.knee,l.hip),sub(r.knee,r.hip)),[knee,ankle]=twoBone(link,end,.435,.420,pole);
  return {hip:link,knee,ankle,...f,hamstring:scalar(l.hamstring||0,r.hamstring||0),load:scalar(l.load||0,r.load||0),drive:scalar(l.drive||0,r.drive||0),muscles:l.muscles||r.muscles?Object.fromEntries(['glute','quad','hamstring','calf'].map(k=>[k,scalar(l.muscles?.[k]||0,r.muscles?.[k]||0)])):undefined,contact:clearance<.005&&Math.abs(ankle[2]-end[2])<.006};
 });
 const arms=a.arms.map((l,i)=>{const r=b.arms[i],shoulder=L(l.shoulder,r.shoulder),pole=L(sub(l.elbow,l.shoulder),sub(r.elbow,r.shoulder)),[elbow,hand]=twoBone(shoulder,L(l.hand,r.hand),.315,.275,pole);return {shoulder,elbow,hand,wristFlex:scalar(l.wristFlex||0,r.wristFlex||0),side:l.side,handIntent:t<.5?l.handIntent:r.handIntent,open:t<.5?l.open:r.open,relaxed:t<.5?l.relaxed:r.relaxed,activation:scalar(l.activation??1,r.activation??1)}});
 const dz=Math.max(0,-Math.min(...legs.map(l=>l.ankle[2]-supportHeight(l)))),M=p=>add(p,[0,0,dz]);
 for(const l of legs){l.hip=M(l.hip);l.knee=M(l.knee);l.ankle=M(l.ankle)}
 for(const l of arms){l.shoulder=M(l.shoulder);l.elbow=M(l.elbow);l.hand=M(l.hand)}
 // Ball center follows the carrying wrist. Keep ownership separate from pose
 // interpolation, particularly at the exact passing release or catch event.
 let football=null,source=(t<.5?a:b);
 if(ball!=='none'&&(ball==='target'?!!b.ball:ball==='grip'||a.ball&&b.ball||ball==='auto'&&source.ball)){
  const left=a.ball||b.ball,right=b.ball||a.ball;
  if(left&&right){const da=a.ball?sub(a.ball.center,a.arms[0].hand):sub(b.ball.center,b.arms[0].hand),db=b.ball?sub(b.ball.center,b.arms[0].hand):da;football={center:add(arms[0].hand,L(da,db)),axis:N(left.axis,right.axis)}}
  else football={center:add(lerp(arms[0].hand,arms[1].hand,.5),mul(F,.04)),axis:up};
 }
 const axisOf=r=>r.headAxis||norm(lerp(r.up,[0,0,1],r.headUpright??.62));
 const pathOf=r=>r.neckPath||[r.loc(0,0,.493),r.loc(0,0,.582)];
 const neckPath=(a.neckPath||b.neckPath)&&t>0&&t<1?[M(L(pathOf(a)[0],pathOf(b)[0])),M(L(pathOf(a)[1],pathOf(b)[1]))]:(t===0?a.neckPath:t===1?b.neckPath:null)?.map(M);
 const headAxis=(a.headAxis||b.headAxis)?N(axisOf(a),axisOf(b)):null;
 const spineSection=z=>{
  const h=a.spineSection(z),k=b.spineSection(z),U=N(h.U,k.U),A=N(h.X,k.X),X=norm(sub(A,mul(U,dot(A,U)))),F=norm(cross(U,X));
  return {C:M(L(h.C,k.C)),U,X,F};
 };
 return {...source,name:ball==='target'&&b.ball?b.name:source.name,motionName:name,ballGrip:ball==='target'&&b.ball?(b.ballGrip||(/^(runhuman_ball_|runjog_ball_|runaccel_ball_|runsprint_ball_|runflow_ball_|run_ball_|stride_ball_|cut_ball_|routecut_ball_|brakestep_ball_)/.test(b.name)||/^(walk_ball_|brake_ball_|brakestep_ball_|hold_)/.test(b.motionName||'')?'right':'both')):source.ballGrip,hip:M(hip),up,X,F,HU,HX,HF,loc:(x,y,z)=>M(loc(x,y,z)),spineSection,pelvicPitch:scalar(a.pelvicPitch,b.pelvicPitch),head:M(L(a.head,b.head)),neck:M(L(a.neck,b.neck)),headAxis,neckPath,headTurn:scalar(a.headTurn,b.headTurn),headUpright:scalar(a.headUpright??.62,b.headUpright??.62),arms,legs,ball:football};
}
// Compact, deterministic dynamic transition IDs permitted by the renderer.
// blend2(source,target) = one of six intermediate skeletal weights.
export function parseBlendPose(name){
 if(typeof name!=='string'||name.length>340)return null;
 const m=/^blend([0-6])\((.*)\)$/.exec(name);if(!m)return null;
 let level=0,comma=-1;
 for(let i=0;i<m[2].length;i++){const c=m[2][i];if(c==='(')level++;else if(c===')')level--;else if(c===','&&level===0){comma=i;break}if(level<0)return null}
 if(comma<1)return null;
 return {step:+m[1],from:m[2].slice(0,comma),to:m[2].slice(comma+1)};
}
export function isPose(name,depth=0){if(POSES.includes(name))return true;if(depth>5)return false;const m=parseBlendPose(name);return !!m&&isPose(m.from,depth+1)&&isPose(m.to,depth+1)}
export function rig(name='stance_WR',build='balanced',opts={}){
 const mix=parseBlendPose(name);if(mix&&isPose(name)){const a=rig(mix.from,build,opts),b=rig(mix.to,build,opts);return blendRig(a,b,smooth01(mix.step/6),name,{ball:'target'})}
 const tokens=name.split('_'),i=Number(tokens.at(-1))-1,B=(n,o={})=>baseRig(n,build,{role:opts.role,...o}),blend=(a,b,t,extra)=>blendRig(a,b,t,name,extra);
 if(tokens[0]==='ready'&&roles.includes(tokens[1])){let p=B('stance_'+tokens[1],{activity:{kind:'ready',phase:i/8}});if(tokens[1]==='QB')p.ball=null;return {...p,motionName:name}}
 if(/^idle_/.test(name))return {...B('model_stand',{activity:{kind:'idle',phase:i/8}}),motionName:name};
 if(/^hold_/.test(name))return {...B('model_stand',{activity:{kind:'idle',phase:i/8,ball:true}}),motionName:name};
 if(/^pocket_/.test(name))return {...B('throw_set',{activity:{kind:'ready',phase:i/8}}),motionName:name};
 if(/^dropfluid_/.test(name)){const n=name.startsWith('drop')?'drop_':'backpedal_',a=Math.floor(i/2),t=(i%2)*.5;return blend(B(n+(a+1)),B(n+((a+1)%4+1)),t,{ball:n==='drop_'?'grip':'none'})}
 if(/^engage_/.test(name))return {...B('block_engaged',{activity:{kind:'block',phase:i/8}}),motionName:name};
 if(/^walk_/.test(name))return {...B('model_stand',{activity:{kind:'walk',phase:i/12,ball:name.includes('ball')}}),motionName:name};
 if(/^launch_/.test(name)){let role=tokens[1]||'WR';return blend(B('stance_'+role),B('runaccel_'+(1+i*2)),smooth01((i+1)/4),{ball:'none'})}
 if(/^brake_/.test(name)){const ball=name.includes('ball'),prefix=ball?'stride_ball_':'stride_',a=B(prefix+([3,4,5,6,7][i]||3)),b=B('model_stand',{activity:{kind:'walk',phase:(i+1)/12,ball}});return blend(a,b,smooth01((i+1)/5),{ball:ball?'grip':'none'})}
 if(/^unblock_/.test(name))return blend(B('block_engaged',{activity:{kind:'block',phase:.5}}),B('model_stand'),smooth01((i+1)/5),{ball:'none'});
 if(/^passload_/.test(name))return blend(B('throw_set'),B('throw_windup'),smooth01((i+1)/5),{ball:'grip'});
 if(/^passfollow_/.test(name)){let q=(i+1)/6;if(q<.48)return blend(B('throw_windup'),B('throw_release'),Math.min(1,q/.48),{ball:'none'});return blend(B('throw_release'),B('model_stand'),smooth01((q-.48)/.52),{ball:'none'})}
 if(/^secure_/.test(name))return blend(B(tokens[1]==='high'?'catch_high':'catch_chest'),B('catch_secure'),smooth01((i+1)/5),{ball:'grip'});
 if(/^handoff_/.test(name)){return blend(B('throw_set'),B('model_stand'),smooth01((i+1)/5),{ball:i<2?'grip':'none'})}
 return baseRig(name,build,opts);
}
