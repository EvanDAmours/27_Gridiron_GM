// Extra samples of the same rig as the shipped sheets. One outstanding job,
// no synchronous rasterization, and a complete fallback cycle at every tier.
// Every family the banks sample sparsely: the rig's full cycle, how many of it the shipped sheets hold.
// (run, look, jog: receivers on routes and everyone chasing; carry: the ball carrier; back: a backpedal in coverage)
const FAM={run:{pose:'runhuman_',full:24,base:6},look:{pose:'runhuman_',full:24,base:6},jog:{pose:'runjog_',full:24,base:4},
 carry:{pose:'runhuman_ball_',full:24,base:6,ball:true},back:{pose:'backfluid_',full:8,base:4}};
export const strideFamily=cat=>!!FAM[cat];
// (staleness counts draws, not seconds: between plays nobody asks, and that mustn't age the set)
const rows=new Map(), limit=64, STALE=2400;
let tick=0;const now=()=>tick;
let profiles,makeCanvas,worker,busy,seq=0,errors=0,made=0,evicted=0,primes=0;
const stop=()=>{worker?.terminate();worker=null;busy=null};
function fail(){errors++;stop()}
function request(id,cat,yaw,priority){
 const key=id+'|'+cat+'|'+yaw;tick++;
 let row=rows.get(key);
 if(!row){
  const p=profiles.get(id);if(!p?.appearance||!worker)return;
  // Full: replace only a row nobody has drawn for a while (the other side's men after a change of possession),
  // never one still in use, so the set on the field fills and stays instead of evicting itself.
  if(rows.size>=limit){const [k0,r0]=rows.entries().next().value;if(now()-r0.used<STALE)return;rows.delete(k0);evicted++}
  const fam=FAM[cat];if(!fam)return;
  const [team,kit]=id.split('|'),base=fam.base,full=fam.full;
  const missing=Array.from({length:full},(_,i)=>i).filter(i=>i%(full/base));
  const order=missing.filter(i=>!(i%2)).concat(missing.filter(i=>i%2));
  row={key,cat,base,full,pose:fam.pose,order,priority,frames:[],next:0,bytes:0,
    d:{...p,team,kit,skin:p.appearance.skinTone,ball:!!fam.ball,yaw,head:0,pitch:0,roll:0,
      ...(cat==='look'?{look:yaw<0?60:-60,read:1,press:0,leverage:0}:{})}};
  made++;
 }
 rows.delete(key);rows.set(key,row);row.used=now();row.priority=Math.max(row.priority,priority);
 pump();return row;
}
function pump(){
 if(!worker||busy)return;
 let best,rank=-Infinity;
 for(const r of rows.values()){
  if(r.next>=r.order.length)continue;
  const score=r.priority+(r.next<r.full/2-r.base?100:0);
  if(score>rank){best=r;rank=score}
 }
 if(!best)return;
 const i=best.order[best.next],pose=best.pose+(i+1);
 busy={row:best,i,key:++seq};
 try{worker.postMessage({key:seq,d:{...best.d,pose}})}catch{fail()}
}
function receive({data:f}){
 if(!busy||busy.key!==f.key)return;
 const {row,i}=busy;busy=null;
 if(rows.get(row.key)===row){
  try{
   if(f.error||f.width!==144||f.height!==136)throw Error('stride frame');
   const a=new Uint8ClampedArray(f.data);
   // Tight bounds keep unused transparent pixels out of the mobile cache.
   let x=144,y=136,r=0,b=0;
   for(let k=3;k<a.length;k+=4)if(a[k]){
    const u=(k>>2)%144,v=Math.floor((k>>2)/144);
    x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v);
   }
   const w=r-x+1,h=b-y+1,atlas=makeCanvas(w,h);
   atlas.getContext('2d').putImageData(new ImageData(a,144,136),-x,-y,x,y,w,h);
   row.frames[i]={atlas,x:0,y:0,w,h,ox:x,oy:y};
   row.bytes+=w*h*4;row.next++;
  }catch{fail();return}
 }
 pump();
}
export function primeStrides(map,cv){
 stop();rows.clear();profiles=map;makeCanvas=cv;primes++;
 if(typeof Worker==='undefined')return;
 try{
  worker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=receive;worker.onerror=fail;
  let rtl=globalThis.matchMedia?.('(pointer: coarse)')?.matches;
  try{const d=localStorage.getItem('arcade_dir');if(d)rtl=d==='rtl'}catch{}
  let n=0;
  for(const [id,p] of map)if(p.role==='WR'&&id.includes('|home|')&&n++<3)request(id,'run',rtl?-75:75,1);
 }catch{fail()}
}
export function strideCell(id,cat,yaw,phase,base,metrics,priority){
 const row=request(id,cat,yaw,priority??(cat==='carry'?6:cat==='jog'?2:5));
 if(!row||row.next<row.full/2-row.base)return base;
 const count=row.next===row.order.length?row.full:row.full/2;
 metrics['stride'+(count===row.full?24:12)]++;
 // (floor, the same as the caller's stock frame: on a stock sample the caller's own cell is the right one)
 const i=Math.floor((((phase%1)+1)%1)*count)%count*(row.full/count);
 // The nearest stock sample is already selected by the caller.
 return row.frames[i]||base;
}
export function strideStats(){
 let bytes=0,ready=0;
 for(const r of rows.values()){bytes+=r.bytes;if(r.next===r.order.length)ready++}
 return {strideMiB:+(bytes/1048576).toFixed(2),strideBanks:ready,strideErrors:errors,strideRows:rows.size,strideMade:made,strideEvicted:evicted,stridePrimes:primes};
}
