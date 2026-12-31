// State-aware skeletal motion handoff. A cached blend key encodes the actual
// outgoing pose + incoming pose, rather than restarting a preauthored clip.
import {rig,isPose,len,sub} from './rig.js';
const mod=(a,n)=>((a%n)+n)%n;
const group=pose=>pose.replace(/_\d+$/,'');
const cyclic=pose=>{const m=/^(runhuman(?:_ball)?|runjog(?:_ball)?|runaccel(?:_ball)?|runsprint(?:_ball)?|runflow(?:_ball)?|cb_pedal|cb_shuffle_left|cb_shuffle_right|backfluid|shuffle_left|shuffle_right|walk(?:_ball)?|stride(?:_ball)?)_(\d+)$/.exec(pose);if(!m)return null;return {group:m[1],i:+m[2]-1,n:/^(runhuman|runjog|runaccel|runsprint)/.test(m[1])?24:m[1].startsWith('runflow')?16:m[1].startsWith('cb_')?20:m[1]==='backfluid'?8:12}};
function family(pose){
 if(/^(qb|wr|db)_presnap_/.test(pose))return 'ready';
 if(/^qb_throw_/.test(pose))return 'release';
 if(/^qb_exchange_/.test(pose))return 'exchange';
 if(/^qb_recover_/.test(pose))return 'recover';
 if(/^(qb_scan|wr_watch|db_watch)_/.test(pose))return 'watch';
 if(/^ready_|^stance_|^cb_ready_/.test(pose))return 'ready';
 if(/^idle_|^model_stand$/.test(pose))return 'idle';if(/^hold_/.test(pose))return 'hold';
 if(/^(runhuman|runjog|runaccel|runsprint)_/.test(pose))return (pose.includes('_ball_')?'carry:':'run:')+pose.split('_')[0];
 if(/^runflow_ball_|^stride_ball_|^run_ball_/.test(pose))return 'carry';
 if(/^runflow_|^stride_|^run_/.test(pose))return 'run';
 if(/^walk_ball_/.test(pose))return 'walk_ball';if(/^walk_/.test(pose))return 'walk';
 if(/^(cut_|routecut_|hipturn_)/.test(pose))return group(pose);
 if(/^brakestep_/.test(pose))return pose.includes('_ball_')?'brake_ball':'brake';
 if(/^catch_|^secure_/.test(pose))return 'catch';
 if(/^passload_|^throw_windup$/.test(pose))return 'load';
 if(/^passfollow_|^throw_release$/.test(pose))return 'release';
 if(/^pocket_|^throw_set$/.test(pose))return 'pocket';
 if(/^launch_/.test(pose))return 'launch';
 if(/^brake_ball_/.test(pose))return 'brake_ball';if(/^brake_/.test(pose))return 'brake';
 return group(pose)
}
const pointDist=(a,b)=>{const d=sub(a,b);return len(d)**2};
export function poseDistance(a,b){
 let d=2*pointDist(a.hip,b.hip)+pointDist(a.head,b.head);
 for(let i=0;i<2;i++){const l=a.legs[i],r=b.legs[i];d+=3*pointDist(l.ankle,r.ankle)+1.8*pointDist(l.knee,r.knee);
 if(l.contact===true&&r.contact!==true)d+=.012;
 d+=.65*pointDist(a.arms[i].elbow,b.arms[i].elbow)+.8*pointDist(a.arms[i].hand,b.arms[i].hand)}
 return d
}
// (the answer depends only on the two poses and the build: worked out once, then remembered. A snap turns
// every player into a new gait at once, and building every frame of every cycle again then was a dropped frame)
const phaseMemo=new Map();
function bestPhase(from,cycle,build){
 const key=from+'|'+cycle.group+'|'+cycle.n+'|'+build;const hit=phaseMemo.get(key);if(hit!=null)return hit;
 const a=rig(from,build);let min=Infinity,best=cycle.i;
 for(let j=0;j<cycle.n;j++){const b=rig(cycle.group+'_'+(j+1),build),score=poseDistance(a,b);if(score<min){min=score;best=j}}
 if(phaseMemo.size>2000)phaseMemo.clear();phaseMemo.set(key,best);
 return best
}
function duration(from,to){
 if(/^(cut_|routecut_|hipturn_|cb_open_|cb_drive_)/.test(to))return .09; // fully establish outside-foot plant
 if(to==='watch')return .16;
 if(to==='recover')return .10;
 if(to==='release')return .075; // pass ownership changes on the release tick
 if(to==='catch')return .16;
 if(from==='catch')return .18;
 if(to.startsWith('run')||to.startsWith('carry'))return .16;
 if(to.startsWith('brake'))return .16;
 if(to==='idle'||to==='hold')return .20;
 if(to==='launch')return .11;
 if(to==='ready')return .16;
 return .135;
}
export class MotionChain{
 constructor({build='balanced'}={}){this.build=build;this.reset()}
 reset(){this.last=null;this.current=null;this.kind=null;this.phaseOffset=0;this.transition=null;this.lastTarget=null}
 step(dt,target,{kindOverride=null}={}){
  if(!isPose(target)){this.reset();return target}
  const kind=kindOverride||family(target),cycle=cyclic(target);
  if(!this.current){this.current=target;this.kind=kind;this.lastTarget=target;return target}
  if(kind!==this.kind){
   const from=this.current.length<230?this.current:this.lastTarget,prior=this.kind;
   // Select the phase that actually matches the body/feet at the transition.
   if(cycle){const old=cyclic(this.lastTarget||'');const preserve=old&&old.n===cycle.n&&((/^run(human|jog|accel|sprint|flow)/.test(old.group)&&/^run(human|jog|accel|sprint|flow)/.test(cycle.group))||(old.group.startsWith('walk')&&cycle.group.startsWith('walk')));
    const phase=preserve?old.i:bestPhase(from,cycle,this.build);
    this.phaseOffset=mod(phase-cycle.i,cycle.n);
   }else this.phaseOffset=0;
   this.transition={from,elapsed:0,duration:duration(prior,kind)};this.kind=kind;
  }else if(this.transition)this.transition.elapsed+=Math.max(0,Math.min(.12,dt));
  if(cycle)target=cycle.group+'_'+(1+mod(cycle.i+this.phaseOffset,cycle.n));
  this.lastTarget=target;
  // At cut plant stages 2/3 the authored outside foot must be exact.
  const plant=/^cb_(?:open|drive)_(?:left|right)_[4567]$/.test(target)||/^cut_(?:ball_)?(?:left|right)_[23]$/.test(target)||/^(routecut|hipturn)_(?:ball_)?(?:left|right)_[345]$/.test(target);
  if(plant)this.transition=null;
  if(this.transition){
   const tr=this.transition,progress=tr.elapsed/tr.duration;
   if(progress>=1)this.transition=null;
   else {const n=Math.min(5,Math.round(progress*6)),key='blend'+n+'('+tr.from+','+target+')';
    if(isPose(key)){this.last=this.current;this.current=key;return key}
    this.transition=null;
   }
  }
  this.last=this.current;this.current=target;return target;
 }
}
// Deterministic close-up showcase exercising the exact mixer used by live play.
export function showcaseTarget(t){
 const n=(x,count)=>1+mod(Math.floor(x),count);
 if(t<.65)return 'ready_WR_'+n(t*2.7,8);
 if(t<.87)return 'launch_WR_'+Math.min(4,1+Math.floor((t-.65)/.22*4));
 if(t<1.28)return 'runaccel_'+n((t-.87)*31,24);
 if(t<1.9)return 'runhuman_'+n((t-1.28)*39,24);
 if(t<2.13)return 'catch_chest';
 if(t<2.43)return 'secure_chest_'+Math.min(5,1+Math.floor((t-2.13)/.3*5));
 if(t<3.08)return 'runhuman_ball_'+n((t-2.43)*39,24);
 if(t<3.44)return 'routecut_ball_left_'+Math.min(8,1+Math.floor((t-3.08)/.36*8));
 if(t<4.08)return 'runsprint_ball_'+n((t-3.44)*46,24);
 if(t<4.46)return 'brakestep_ball_'+Math.min(8,1+Math.floor((t-4.08)/.38*8));
 return 'hold_'+n((t-4.46)*2.4,8)
}
export function makeShowcase(build='balanced',fps=24){
 const c=new MotionChain({build}),frames=[];for(let t=0;t<5.5;t+=1/fps)frames.push(c.step(1/fps,showcaseTarget(t)));return frames
}
