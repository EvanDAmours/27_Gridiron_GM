// Local test adapter for the original arcade engine. It consumes (never sets)
// authoritative entity positions, velocity, mode, receiver assignment and ball state.
import {CoverageController} from './coverageController.js';
import {wrapAngle,headingOf,visualYaw,PlantLock} from './locomotion.js';
import {rig,add,mul,sub,lerp,norm,twoBone,deg} from './rig.js';
import {renderPlayer,toCanvas} from './player.js';
import {footContactPoint} from './footRig.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const names={ready:'SET',pedal:'BACKPEDAL',shuffle:'SHUFFLE',open:'OPEN HIPS',drive:'PLANT / DRIVE',carry:'PURSUIT'};
const special=/^(swat|tackle|fall|whiff|hit_reel|getup|stumble|td_|spin|juke|catch_secure)/;
export const native={width:96,height:112,scale:44,anchorX:48,anchorY:102,elevation:13};
export class EngineCBLayer{
 constructor({canvasFactory,cache=new Map(),budget=Infinity}={}){this.factory=canvasFactory;this.cache=cache;this.budget=budget;this.states=new Map();this.current=null;this.metrics={newFrames:0,hits:0,fallback:0,draws:0,states:{},footLocks:0,skipped:0,renderMs:0,maxMs:0};this.draw=this.draw.bind(this)}
 reset(){this.states=new Map();this.current=null}
 step(S,dt){
  if(this.current!==S){this.reset();this.current=S}
  for(let e of Object.values(S.ents)){
   if(e.side!=='def'||!/^CB/.test(e.key))continue;
   let r=this.states.get(e.key);
   if(!r){r={ctrl:new CoverageController({heading:-90,build:'lean',worldToModel:.50}),lock:new PlantLock(),offset:[0,0],committed:false};this.states.set(e.key,r)}
   const sp=Math.hypot(e.vx||0,e.vy||0),qb=S.ents.QB,f=S.ball.flight,pass=S.call?.startsWith('pass'),hold=S.ball.holder==='QB',assigned=Object.keys(S.cover||{}).find(k=>S.cover[k]===e.key);
   let wr=assigned?S.ents[assigned]:null,zone=S.zone?.[e.key];
   if(zone)wr=Object.values(S.ents).filter(x=>x.side==='off'&&['X','Z','SLOT','TE','RB'].includes(x.key)&&x.mode!=='block').sort((a,b)=>dist(a,e)-dist(b,e))[0]||wr;
   let mode='ready';const gap=wr?e.x-wr.x:5,velHeading=sp>.25?headingOf(e.vx,e.vy):-90;
   if(S.phase==='presnap'){r.committed=false;r.ctrl.heading=-90}
   else if(sp>.32){
    if(pass&&hold&&e.mode==='cover'&&!r.committed){
     if(e.vx>Math.max(.55,Math.abs(e.vy)*.65)&&sp<e.top*.83&&!(gap<1.4&&wr?.vx>4.3))mode='pedal';
     else if(Math.abs(e.vy)>Math.max(.5,Math.abs(e.vx)*1.15)&&sp<5.6)mode='shuffle';
     else if(sp<1.30&&e.vx>=-.45)mode='pedal';
     else {mode='carry';if(e.vx>1&&sp>e.top*.78||gap<.8&&wr?.vx>4)r.committed=true}
    }else {mode='carry';r.committed=true}
   }
   const target=f&&!f.kick&&(f.target===assigned||dist(e,S.ball)<4.1)?S.ball:wr||qb||S.ball;
   r.coverInfo={receiver:wr?.key,gap:wr?dist(wr,e):99,ballRead:!!(f&&!f.kick&&wr&&f.target===wr.key&&dist(e,wr)<6&&S.t>f.t0+.12),preferred:wr?Math.sign(wr.y-e.y):0};
   const track=target?headingOf(target.x-e.x,target.y-e.y):-90,face=r.committed&&sp<.35?r.ctrl.heading:-90;
   const preferred=wr&&wr.y!==e.y?Math.sign(e.y-wr.y):e.y<0?-1:1;
   const q=r.ctrl.step(dt,e.vx||0,e.vy||0,{mode,face,track,ballTrack:f?1:0,preferredTurn:preferred,readyVariant:S.phase==='presnap'?'presnap':['done','tackle','fall'].includes(S.phase)?'postplay':'ready'});r.q=q;r.mode=mode;
   // Freeze the actual low point of the outside cleat only during a loaded pivot.
   const active=q.plantSide&&q.cutStage>=2&&q.cutStage<=6;
   if(active){const p=rig(q.pose,'lean',{role:'DB'}),foot=p.legs[q.plantSide==='right'?0:1],f=footContactPoint(foot),h=deg(q.heading);
    if(foot.contact){r.offset=r.lock.offset([e.x,e.y],[(Math.cos(h)*f[0]+Math.sin(h)*f[1])/.50,(-Math.sin(h)*f[0]+Math.cos(h)*f[1])/.50],q.plantSide,true);this.metrics.footLocks++}else{r.lock.reset();r.offset=r.offset.map(v=>v*.7)}
   }else{r.lock.reset();r.offset=r.offset.map(v=>v*.70)}
   this.metrics.states[q.state]=(this.metrics.states[q.state]||0)+1;
  }
 }
 beginDraw(){this.remaining=this.budget}
 draw(ctx,cam,S,e,team,away,info){
  const r=this.states.get(e.key),q=r?.q;
  if(!q||S.kind||e.side!=='def'||!/^CB/.test(e.key))return false;
  // Keep the existing game's authored contacts and ball-owning sprites.
  if(e.down>0||S.ball.holder===e.key||S.wrap?.d===e||S.tackler===e&&['tackle','fall'].includes(S.phase)||special.test(info.p2?.n||'')){this.metrics.fallback++;r.status='ORIGINAL CONTACT';return false}
  r.status=names[q.state]||q.state;let yaw=Math.round(visualYaw(q.heading*(cam.fx||1))/10)*10,head=Math.round(q.headTurn*(cam.fx||1)/10)*10;
  const club=team.ab||'NYG',key=[club,away?'away':'home',q.pose,yaw,head].join('|');let c=this.cache.get(key);
  if(!c){
   if(this.remaining<=0){this.metrics.skipped++;c=r.last;if(!c)return false}
   else{
    const start=performance.now();let p=rig(q.pose,'lean',{role:'DB'});p={...p,headTurn:clamp(p.headTurn*.25+head,-62,62),ball:null};
    const im=renderPlayer({position:'DB',build:'lean',number:e.p?.num||21,skinTone:'medium',gloves:'white',fieldNumbers:'off'},{...native,team:club,kit:away?'away':'home',pose:q.pose,yaw,rigOverride:p});c=toCanvas(im,this.factory);this.cache.set(key,c);this.metrics.newFrames++;this.remaining--;const elapsed=performance.now()-start;this.metrics.renderMs+=elapsed;this.metrics.maxMs=Math.max(this.metrics.maxMs,elapsed);
   }
  }else this.metrics.hits++;
  r.last=c;this.metrics.draws++;
  const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale),[sx,sy]=cam.toScreen(e.x+r.offset[0],e.y+r.offset[1]);ctx.imageSmoothingEnabled=false;const dest=[Math.round(sx-native.anchorX*sc),Math.round(sy-native.anchorY*sc),Math.round(native.width*sc),Math.round(native.height*sc)];if(c.atlas)ctx.drawImage(c.atlas,c.x,c.y,native.width,native.height,...dest);else ctx.drawImage(c,...dest);return true;
 }
}
