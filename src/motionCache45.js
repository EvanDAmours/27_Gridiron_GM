import {rushDescriptor} from './rush48.js';
import {trackPass} from './interaction45.js';
// Background raster workers (a small pool: one frame takes tens of milliseconds, and a play asks for a few
// hundred) with a bounded, cropped cache and complete-clip fallback. One frame of a row in flight at a time.
const rows=new Map(),LIMIT=256,MAX_BYTES=24*1048576;let profiles,canvas,worker,pool=[],serial=0,errors=0,clock=0;
const POOL=2;const asked={}; /* (per mode: how often a row was whole when asked for) */
const inFlight=r=>pool.some(w=>w.busy?.r===r);
export const angles45=[-135,-75,-45,0,45,75,135,180];
const angle=(a,b)=>Math.abs(((a-b+540)%360+360)%360-180);
const view=yaw=>angles45.reduce((a,b)=>angle(yaw,a)<angle(yaw,b)?a:b);
function stop(){for(const w of pool)w.terminate();pool=[];worker=null}
export function primeMotion45(map,factory){stop();rows.clear();profiles=map;canvas=factory;errors=0;clock=0;if(typeof Worker==='undefined')return;try{for(let i=0;i<POOL;i++){const w=new Worker(new URL('./motionWorker45.js',import.meta.url),{type:'module'});w.busy=null;w.onmessage=e=>receive(w,e);w.onerror=()=>{errors++;stop()};pool.push(w)}worker=pool[0];
 let rtl=false;try{rtl=localStorage.getItem('arcade_dir')==='rtl'||!localStorage.getItem('arcade_dir')&&globalThis.matchMedia?.('(pointer: coarse)').matches}catch{}
 let n=0;for(const [id,p] of map)if(['WR','TE','RB'].includes(p.role)&&n++<10){
  motionRow45(id,'catch45:body',rtl?-75:75,{mode:'event',priority:2});
  motionRow45(id,'brakestep',rtl?-75:75,{priority:1});
 }
 }catch{errors++;stop()}}
function pump(){
 for(let i=0;i<Math.min(active,pool.length);i++)if(!pool[i].busy)dispatch(pool[i]);
}
function dispatch(w){
 // (what's on screen now first: a row nobody has asked for in a while, a catch from the last play, drops to the
 // back of the queue behind the matchup at the line now, however urgent it was then)
 const prio=r=>clock-r.used>320?0:r.priority;
 // (at the same urgency the row nearest done goes first: a row shows only once it's whole, so half-drawing several
 // at once shows none of them sooner)
 let next;for(const r of rows.values())if(r.next<r.count&&!inFlight(r)&&(!next||prio(r)>prio(next)||prio(r)===prio(next)&&(r.next>next.next||r.next===next.next&&r.used>next.used)))next=r;
 if(!next)return;w.busy={r:next,key:++serial};
 const d={...next.d};
 if(next.mode==='trench'){
  const j=next.next+(next.clip==='finish48'?11:0);
  Object.assign(d,rushDescriptor(d,next.kind,j,next.actor==='def',next.side,d.yaw));
 }
 else if(next.mode==='pose')d.pose=next.clip+'_'+(next.count===12?next.next*2+1:next.next+1);
 else if(next.mode==='ground')d.ground=next.next+1;
 else if(next.mode==='trial'){const [,group,name,i,role]=next.clip.split(':');d.trial={group,name,i:+i,role,u:next.count>1?next.next/(next.count-1):0}} /* (a V48A-V53 action: src/trials) */
 else {d.eventStage=next.next;trackPass(d,next.plan,next.fx)}
 try{w.postMessage({key:serial,d})}catch{errors++;stop()}
}
function trim(r){
 let bytes=0;for(const q of rows.values())bytes+=q.bytes;
 while(bytes>MAX_BYTES&&rows.size>1){let cold=null;for(const q of rows.values())if(q!==r&&(!cold||q.used<cold.used))cold=q;if(!cold)break;bytes-=cold.bytes;rows.delete(cold.key)}
}
// During a snap only one worker draws (the phone keeps a core for the game itself); between snaps both do.
let active=POOL;export const pace45=live=>{active=live?1:POOL};
function receive(w,{data:f}){
 const busy=w.busy;if(!busy||f.key!==busy.key)return;const {r}=busy;w.busy=null;
 if(rows.get(r.key)===r){
  if(f.error){errors++;rows.delete(r.key)}
  else if(f.bitmap){r.frames[r.next++]={atlas:f.bitmap,x:0,y:0,w:f.w,h:f.h,ox:f.ox,oy:f.oy,support:f.support,contactOffset:f.contactOffset};r.bytes+=f.w*f.h*4;trim(r)}
  else try{
   const a=new Uint8ClampedArray(f.data);let x=144,y=136,right=0,bottom=0;
   for(let k=3;k<a.length;k+=4)if(a[k]){const u=(k>>2)%144,v=Math.floor((k>>2)/144);x=Math.min(x,u);y=Math.min(y,v);right=Math.max(right,u);bottom=Math.max(bottom,v)}
   const w=right-x+1,h=bottom-y+1;if(w<1||h<1)throw Error('empty motion');
   const im=canvas(w,h);im.getContext('2d').putImageData(new ImageData(a,144,136),-x,-y,x,y,w,h);
   r.frames[r.next++]={atlas:im,x:0,y:0,w,h,ox:x,oy:y,support:f.support,contactOffset:f.contactOffset};r.bytes+=w*h*4;
   trim(r);
  }catch{errors++;rows.delete(r.key)}
 }
 pump();
}
export function motionRow45(id,clip,yaw,{mode='pose',count=8,ball=false,side=1,priority=2,actor,kind,contact,plan,fx=1,partial=false,warm=false}={}){
 if(!worker)return null;const p=profiles?.get(id);if(!p)return null;
 if(mode==='event'&&/:(body|scoop|extend|high|jump|toe)$/.test(clip))side=1;
 if(clip.startsWith('approach45:'))count=4;
 yaw=view(yaw);const key=[id,clip,yaw,side,plan?.heading,plan?.look,plan?.exit,plan?fx:null,actor,kind,ball,contact?.carrier?.id,contact?.defender?.id,contact?.angle].join('|');let r=rows.get(key);
 if(!r){
  if(rows.size>=LIMIT){let cold=null;for(const q of rows.values())if(!inFlight(q)&&(!cold||q.used<cold.used))cold=q;if(cold)rows.delete(cold.key)}
  const [team,kit]=id.split('|');r={key,clip,side,actor,kind,plan:plan&&{...plan},fx,mode,count,next:0,frames:[],bytes:0,priority,used:++clock,d:{...p,team,kit,head:0,pitch:0,roll:0,yaw,ball,pose:'catch_chest',...(mode==='event'?{event:clip.split(':')[0],variant:clip.split(':')[1],handSide:side}:{}),...(mode==='ground'?{contactActor:actor,contactKind:kind,...(contact?{contact45:contact}:{})}:{})}};rows.set(key,r);
 }
 r.used=++clock;r.priority=Math.max(r.priority,priority);pump();const done=r.next===r.count;
 if(!warm){const s=asked[mode]??={hit:0,miss:0};if(done)s.hit++;else s.miss++}
 return partial||done?r:null;
}
export const motionCell45=(id,clip,yaw,stage,opts)=>motionRow45(id,clip,yaw,opts?.plan?{...opts,partial:true}:opts)?.frames[Math.max(0,Math.min((opts?.count||8)-1,stage))];
export function motionStats45(){let bytes=0,ready=0;for(const r of rows.values()){bytes+=r.bytes;if(r.next===r.count)ready++}return {motion45MiB:+(bytes/1048576).toFixed(2),motion45Rows:rows.size,motion45Ready:ready,motion45Errors:errors,motion45Pending:[...rows.values()].filter(r=>r.next<r.count).length,motion45Asked:Object.fromEntries(Object.entries(asked).map(([k,v])=>[k,+(v.hit/Math.max(1,v.hit+v.miss)).toFixed(3)+' of '+(v.hit+v.miss)]))}}
