// Six shuffled pace families. The ball itself is the timing cue.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
export const PASS_CLASSES=Object.freeze({
 bullet:{speed:[225,285],arc:[7,11],perfect:.042,good:.078,edge:.118},
 touch:{speed:[145,177],arc:[18,24],perfect:.046,good:.086,edge:.13},
 lob:{speed:[91,116],arc:[32,39],perfect:.05,good:.09,edge:.135}
});
export const GAUNTLET_COUNT=6;
export function makeGauntletPlan(random=Math.random){
 const r=()=>clamp(random(),0,.999999),shuffle=['bullet','bullet','touch','touch','lob','lob'];
 for(let i=shuffle.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[shuffle[i],shuffle[j]]=[shuffle[j],shuffle[i]];}
 const first=r()<.5?1:-1;
 return shuffle.map((type,i)=>{
  const spec=PASS_CLASSES[type],dir=i%2===0?first:-first,cx=126+i*13.6,fromX=dir===1?309:11;
  const speed=mix(...spec.speed,r()),arc=mix(...spec.arc,r());
  const duration=clamp(Math.abs(fromX-(cx+dir*20))/speed,.42,1.8);
  return {index:i,type,dir,cx,fromX,fromY:112,duration,arc,speed,wait:mix(.62,1.17,r()),perfect:spec.perfect,good:spec.good,edge:spec.edge};
 });
}
// Parabolic trajectory: q = 1 at the true glove midpoint; overshoot on a drop.
export function passAt(pass,to,elapsed){
 const q=clamp(elapsed/pass.duration,0,3);
 // Prevent high lobs being hidden under the HUD (the apex stays on the field).
 const arc=Math.min(pass.arc,Math.max(4,(pass.fromY+to.y)/2-62));
 return {x:mix(pass.fromX,to.x,q),y:mix(pass.fromY,to.y,q)-4*arc*q*(1-q),q,
  angle:Math.atan2(to.y-pass.fromY-4*arc*(1-2*q),to.x-pass.fromX)};
}
export function createGauntlet({random=Math.random,plan=makeGauntletPlan(random)}={}){
 const state={phase:'ready',plan,index:0,elapsed:0,passAge:0,waitAge:0,recoverAge:0,results:[],score:0,res:null,attempt:null,last:null};
 let lastTime=null;
 function begin(){state.phase='wait';state.waitAge=0;state.passAge=0;state.recoverAge=0;state.attempt=null;}
 const current=()=>plan[state.index];
 function grade(error,p){
  if(error>=-p.perfect&&error<=.025)return {pts:1,label:'PERFECT',grade:'perfect'};
  if(error>=-p.good&&error<=.043)return {pts:.6,label:'GOOD',grade:'good'};
  if(error>=-p.edge&&error<=.060)return {pts:.25,label:'TOUGH CATCH',grade:'edge'};
  return {pts:0,label:error<0?'EARLY DROP':'LATE DROP',grade:'miss'};
 }
 function settle(){
  const p=current(),a=state.attempt??{pts:0,label:'DROPPED',grade:'miss',errorMs:null};
  const result={...a,type:p.type,index:p.index};
  state.results.push(result);state.score+=result.pts;state.last=result;state.phase='recover';state.recoverAge=0;
 }
 function step(dt){
  if(state.phase==='ready'||state.phase==='done')return;
  state.elapsed+=dt;
  if(state.phase==='wait'){
   state.waitAge+=dt;
   if(state.waitAge>=current().wait){state.phase='flight';state.passAge=state.waitAge-current().wait;}
  }else if(state.phase==='flight'){
   const p=current();state.passAge+=dt;
   if(state.passAge>=p.duration&&(state.attempt||state.passAge>=p.duration+.060))settle();
  }else if(state.phase==='recover'){
   state.passAge+=dt;state.recoverAge+=dt;
   if(state.recoverAge>=.48){
    if(state.index===plan.length-1){state.phase='done';state.res=state.score/plan.length;}
    else{state.index++;begin();}
   }
  }
 }
 function advance(now){
  if(!Number.isFinite(now))return;
  if(lastTime===null){lastTime=now;return;}
  const ms=now-lastTime;if(ms<=0)return;lastTime=now;
  if(ms>300)return;
  let dt=ms/1000;while(dt>1e-8){const h=Math.min(dt,1/240);step(h);dt-=h;}
 }
 function press(now){
  advance(now);
  if(state.phase==='ready'){begin();return true;}
  if(state.phase!=='flight'||state.attempt)return false;
  const error=state.passAge-current().duration;
  state.attempt={...grade(error,current()),errorMs:Math.round(error*1000)};
  if(error>=0)settle();
  return true;
 }
 return {state,advance,press,resetClock(now){lastTime=Number.isFinite(now)?now:null;}};
}
export function gauntletActionLabel(s){
 if(s.phase==='ready')return 'START GAUNTLET';
 if(s.phase==='done')return 'DONE';
 if(s.phase==='flight'&&!s.attempt)return 'CATCH';
 return 'GET READY...';
}
export function gauntletCanPress(s){return s.phase==='ready'||(s.phase==='flight'&&!s.attempt);}
