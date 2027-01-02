import {combineCounts} from './combineRig64.js';
const states=new WeakMap(),LIMIT=24*1048576;
let current;
export function prepareCombine55(me,appearance){
 if(!me||typeof Worker==='undefined')return me;
 if(current&&current!==me)disposeCombine55(current);current=me;
 const s={appearance,rows:new Map(),queue:[],bytes:0,error:null,keep:new Set()};states.set(me,s);
 try{s.worker=new Worker(new URL('./combineWorker64.js',import.meta.url),{type:'module'});
 s.worker.onmessage=({data:f})=>{
  const r=s.rows.get(f.key);if(!r)return;
  if(f.error){s.error=f.error;s.active=null;return}
  const c=Object.assign(document.createElement('canvas'),{width:f.width,height:f.height});c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f.data),f.width,f.height),0,0);
  r.frames[f.j]={c,meta:f.meta};r.next++;s.bytes+=f.width*f.height*4;
  if(r.next===r.count){r.ready=true;s.active=null;for(const [key,row] of s.rows)if(s.bytes>LIMIT&&row.ready&&!s.keep.has(key)){s.bytes-=row.frames.reduce((n,f)=>n+f.c.width*f.c.height*4,0);s.rows.delete(key)}}
  // Cycle round all views of one stride sample before constructing the next.
  if(!r.ready&&Math.abs(r.dir)!==1){
   s.active=null
   if(s.keep.has(r.key)){s.queue.push(r);s.queue.sort((a,b)=>a.next-b.next)}
  }
  pump(s);
 };s.worker.onerror=e=>{s.error=e.message;s.worker.terminate()};request(me,'stand',1);
 }catch(e){s.error=e.message}return me;
}
function pump(s){if(!s.worker||s.error)return;const r=s.active||s.queue.shift();if(!r)return;s.active=r;s.worker.postMessage({key:r.key,j:r.next,appearance:r.kind==='feed'?{...s.appearance,position:'QB',number:8,jerseyHex:'#f7faff',numberHex:'#132652',pantsHex:'#152955',hairStyle:'short-fade',gloves:'none',necklace:'none'}:r.kind.startsWith('wr')?{...s.appearance,position:'WR',number:17,jerseyHex:'#f1f5fb',numberHex:'#12346a',stripeHex:'#427be8',pantsHex:'#1b3484',hairStyle:'short-fade',build:'lean',necklace:'none'}:s.appearance,kind:r.kind.replace('wrStand','stand').replace('wrRun','run').replace('wrCatch','catch'),dir:r.dir,u:['run','wrRun'].includes(r.kind)?r.next/r.count:r.next/Math.max(1,r.count-1)})}
function request(me,kind,dir){
 const s=states.get(me);if(!s||s.error)return null;const key=kind+'|'+dir;let r=s.rows.get(key);if(r){if(!r.ready&&s.active!==r&&!s.queue.includes(r)){s.queue.unshift(r);if(!s.active)pump(s)}return r;}
 // Drop only complete unused rows. Never display partially baked motion.
 for(const [k,row] of s.rows)if(s.bytes>LIMIT&&row.ready&&k!==key&&!s.keep.has(k)){s.bytes-=row.frames.reduce((n,f)=>n+f.c.width*f.c.height*4,0);s.rows.delete(k)}
 r={key,kind,dir,count:kind==='passer'||kind==='feed'?24:kind==='wrReceive'?32:kind==='wrRun'?24:kind==='wrCatch'?12:kind==='run'&&dir!==1&&dir!==-1?16:combineCounts[kind]||1,next:0,frames:[],ready:false};s.rows.set(key,r);s.queue.unshift(r);if(!s.active)pump(s);return r;
}
export function combineStatus55(me){const s=states.get(me);return s?{error:s.error,bytes:s.bytes,rows:[...s.rows.values()].map(r=>({kind:r.kind,dir:r.dir,ready:r.ready,done:r.next,total:r.count}))}:{rows:[]}}
export function disposeCombine55(me){const s=states.get(me);s?.worker?.terminate();states.delete(me);if(current===me)current=null}
export function jointFrame55(me,kind,phase=0,dir=1){const r=request(me,kind,dir);if(!r?.ready)return null;let u=kind==='run'||kind==='wrRun'||kind==='cut'?((phase%1)+1)%1:Math.min(1,Math.max(0,phase));const j=Math.min(r.count-1,Math.floor(u*(['run','wrRun','receive','wrReceive'].includes(kind)?r.count:r.count-1)));return r.frames[j]}
export function drawJoint55(c,me,x,y,kind,phase,{dir=1,amount=0,scale=1/3,shadowY=null,facing=null}={}){
 if(facing!==null)dir=facing;
 const u=['wrCatch','throw','catch','crouch','land','hit'].includes(kind)?amount:phase,f=jointFrame55(me,kind,u,dir);if(!f)return null;
 const factor=scale*256/(1.78*f.meta.scale),cx=x+24,gy=y+88,[ax,ay]=f.meta.anchor;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.globalAlpha=.25;c.fillStyle='#071b21';c.beginPath();c.ellipse(cx,shadowY??gy,13*scale/(1/3),3,0,0,Math.PI*2);c.fill();c.globalAlpha=1;c.drawImage(f.c,cx-ax*factor,gy-ay*factor,f.c.width*factor,f.c.height*factor);c.restore();
 const point=h=>({x:cx+(h.x-ax)*factor,y:gy+(h.y-ay)*factor});return {leftHand:point(f.meta.hands[0]),rightHand:point(f.meta.hands[1]),hip:point(f.meta.hip)};
}
export function jointGrip55(me,x,y,{dir=1,amount=.55,scale=1/3}={}){
 const f=jointFrame55(me,'catch',amount,dir);if(!f)return null;const factor=scale*256/(1.78*f.meta.scale),[ax,ay]=f.meta.anchor,[a,b]=f.meta.hands;return {x:x+24+((a.x+b.x)/2-ax)*factor,y:y+88+((a.y+b.y)/2-ay)*factor};
}
export function benchPhase57(lift){const q=Math.max(0,Math.min(1,1-lift)),smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};return lift>0?(q<.58?1-smooth(q/.58):smooth((q-.58)/.42)):1}
export function drawJointBench55(c,me,lift){
 const a=lift;
 const f=jointFrame55(me,'bench',a,1);if(!f)return false;c.save();c.imageSmoothingEnabled=true
 const z=56/f.meta.scale
 c.fillStyle='#060c1577'
 for(const [x,y,w,h] of [[149,127,39,9],[166,142,9,3],[191,133,9,3],[108,125,13,4],[150,111,13,4]]){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
 }
 c.drawImage(f.c,162-f.meta.anchor[0]*z,131-f.meta.anchor[1]*z,f.c.width*z,f.c.height*z);c.restore();return true;
}

export const coneViews56=Array.from({length:12},(_,i)=>i*30-150);
export function prewarmCombine56(me,drill){
 const s=states.get(me);if(!s)return {ready:false,error:'Player renderer unavailable',done:0,total:1};
 const specs=drill==='rbskill'?[['stand',1],['crouch',1],['cut',1]]:drill==='defskill'?[['stand',1],['crouch',1],['hit',1]]:drill==='cone'?coneViews56.map(v=>['run',v]).concat(coneViews56.map(v=>['stand',v])):drill==='bench'?[['bench',1]]:drill==='forty'?[['crouch',1],['run',1],['stand',1]]:drill==='vert'?[['stand',1],['crouch',1],['jump',1],['land',1]]:drill==='gauntlet'?[['stand',1],['run',1],['receive',1],['tip',1],['feed',1]]:drill==='passing'?[['stand',1],['passer',1],['wrStand',1],['wrRun',1],['wrReceive',1]]:[[drill,1],[drill,-1]];
 s.keep=new Set(specs.map(([kind,view])=>kind+'|'+view));
 if(s.drill!==drill){s.drill=drill;s.queue=s.queue.filter(row=>s.keep.has(row.key));}
 const rows=specs.map(([kind,view])=>request(me,kind,view));
 return {ready:rows.every(r=>r?.ready),error:s.error,done:rows.reduce((n,r)=>n+(r?.next||0),0),total:rows.reduce((n,r)=>n+(r?.count||1),0)};
}
