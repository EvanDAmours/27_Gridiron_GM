// Gridiron GM V1.3 — 40-yard dash timing challenge.
// Pure, renderer-independent state machine. Times are seconds except external
// monotonic timestamps (milliseconds). Keep existing position/build calibration.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const r2=v=>Math.round(v*100)/100;
const PCT=[0,.36,.60,.81,1],YARDS=[0,10,20,30,40];
export const FORTY_CHECKPOINTS=Object.freeze([
  Object.freeze({yd:6, name:'DRIVE',duration:1.06,perfect:.048,good:.118,weight:.30}),
  Object.freeze({yd:15,name:'ACCELERATE',duration:1.00,perfect:.043,good:.108,weight:.26}),
  Object.freeze({yd:24,name:'TOP SPEED',duration:.94,perfect:.038,good:.098,weight:.23}),
  Object.freeze({yd:34,name:'FINISH',duration:.88,perfect:.034,good:.088,weight:.21})
]);
// First 10 yards consume 36% of an ideal forty, subsequent splits accelerate.
function piece(x,xs,ys){
  for(let i=1;i<xs.length;i++)if(x<=xs[i])return lerp(ys[i-1],ys[i],clamp((x-xs[i-1])/(xs[i]-xs[i-1])));
  return ys[ys.length-1];
}
export function fortyYards(nominal,ideal){return piece(clamp(nominal/ideal),PCT,YARDS);}
function checkpointTime(yd,ideal){return piece(yd,YARDS,PCT)*ideal;}
export function gradeFortyTiming(gate,elapsed){
  if(elapsed==null)return {label:'MISSED',grade:'miss',errorMs:null,loss:1};
  const signed=elapsed-gate.center*gate.duration,err=Math.abs(signed);
  let loss,grade,label;
  if(err<=gate.perfect){loss=.055*err/gate.perfect;grade='perfect';label='PERFECT';}
  else if(err<=gate.good){loss=lerp(.055,.32,(err-gate.perfect)/(gate.good-gate.perfect));grade='good';label='GOOD';}
  else{loss=lerp(.32,1,clamp((err-gate.good)/.16));grade='miss';label=signed<0?'EARLY':'LATE';}
  return {label,grade,errorMs:Math.round(signed*1000),loss};
}
// Caller derives fastTime and slowTime from the existing fortyFor(pos,build,rate)
// endpoints. A small floor margin makes exceptional results demanding without
// changing the game's existing prospect rating or draft formulas.
export function createFortyTiming({fastTime=4.19,slowTime=4.81,random=Math.random}={}){
  if(!Number.isFinite(fastTime)||!Number.isFinite(slowTime)||fastTime<3||slowTime<fastTime)throw new TypeError('Invalid forty calibration');
  const ideal=r2(fastTime+.04),budget=Math.max(.5,r2(slowTime+.10-ideal));
  const plan=FORTY_CHECKPOINTS.map((g,i)=>({...g,index:i,at:checkpointTime(g.yd,ideal),duration:g.duration*(.94+.12*clamp(random())),center:.39+.23*clamp(random())}));
  const state={phase:'ready',ideal,budget,yd:0,t:0,res:null,nominal:0,step:0,scale:1,elapsed:0,gate:null,results:[],feedback:null,checkpoint:0,setRemaining:0,finishAge:0,plan};
  let last=null;const penalties=[];
  const currentPenalty=()=>penalties.reduce((sum,p)=>sum+p.value*clamp((state.nominal-p.start)/(p.end-p.start)),0);
  const slope=()=>penalties.reduce((sum,p)=>sum+(state.nominal>=p.start&&state.nominal<p.end?p.value/(p.end-p.start):0),0);
  const refresh=()=>{state.yd=fortyYards(state.nominal,ideal);state.t=state.nominal+currentPenalty();state.step=state.yd*.35;};
  function openGate(){
    const g=plan[state.checkpoint];if(!g)return;
    state.gate={...g,elapsed:0};state.phase='timing';
    // Slow-motion time is separate from the marker's real-time clock.
    state.feedback=null;
  }
  function resolveGate(elapsed){
    const g=state.gate;if(state.phase!=='timing'||!g)return false;
    const result=gradeFortyTiming(g,elapsed),penalty=budget*g.weight*result.loss;
    const begin=state.nominal,end=Math.min(ideal,begin+.65);
    // Distribute lost time over the next running segment rather than jumping the stopwatch.
    penalties.push({start:begin,end:Math.max(begin+.000001,end),value:penalty});
    const hit={...result,yd:g.yd,name:g.name,index:g.index,penalty};
    state.results.push(hit);state.feedback={...hit,remaining:.64};state.gate=null;
    state.checkpoint++;state.phase='run';return true;
  }
  function finish(){
    if(state.phase==='done')return;
    state.nominal=ideal;refresh();state.res=r2(ideal+penalties.reduce((s,p)=>s+p.value,0));state.t=state.res;state.yd=40;state.phase='done';state.gate=null;state.feedback=null;state.finishAge=0;
  }
  function step(dt){
    if(state.phase==='ready')return;
    if(state.phase==='done'){state.finishAge=Math.min(1,state.finishAge+dt);return;}
    state.elapsed+=dt;
    if(state.phase==='set'){
      state.setRemaining-=dt;if(state.setRemaining<=0){state.phase='run';state.setRemaining=0;}
      return;
    }
    if(state.feedback){state.feedback.remaining-=dt;if(state.feedback.remaining<=0)state.feedback=null;}
    const timing=state.phase==='timing',target=timing?.19:1;
    state.scale+=(target-state.scale)*(1-Math.exp(-dt*(timing?17:15)));
    const g=state.gate;
    // Treat frame gaps as pauses, but preserve time on ordinary 30/60/120Hz displays.
    // Real clock time is nominal running time plus accrued execution losses.
    const nextNominal=state.nominal+dt*state.scale/(1+slope()),next=plan[state.checkpoint];
    if(!timing&&next&&nextNominal>=next.at){
      state.nominal=next.at;refresh();openGate();return;
    }
    state.nominal=Math.min(ideal,nextNominal);refresh();
    if(timing&&g){g.elapsed+=dt;if(g.elapsed>=g.duration)resolveGate(null);}
    if(state.nominal>=ideal&&state.checkpoint===plan.length)finish();
  }
  function advance(now){
    if(!Number.isFinite(now))return state;
    if(last==null){last=now;return state;}
    if(now<last)return state;
    let dt=(now-last)/1000;last=now;
    // Hidden tab / system stall: don't burn an entire timing window offscreen.
    if(dt>.30)return state;
    // Small integration increments make yard triggers and slow-motion ramps stable.
    while(dt>1e-8){const h=Math.min(dt,1/240);step(h);dt-=h;}
    return state;
  }
  function press(now){
    advance(now);
    if(state.phase==='ready'){state.phase='set';state.setRemaining=.85+.60*clamp(random());return true;}
    if(state.phase==='timing')return resolveGate(state.gate.elapsed);
    // Outside a timing gate, input never affects speed and cannot accumulate.
    return false;
  }
  const resetClock=now=>{last=Number.isFinite(now)?now:null;};
  return {state,advance,press,resetClock};
}
export function fortyActionLabel(s){
  if(s.phase==='ready')return 'TAP TO GET SET';
  if(s.phase==='set')return 'WAIT FOR GO...';
  if(s.phase==='timing')return 'TIME YOUR STEP!';
  if(s.phase==='done')return 'DONE';
  return s.feedback?.label||'SPRINTING...';
}
