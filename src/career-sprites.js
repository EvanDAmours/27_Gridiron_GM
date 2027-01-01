import {rearPose} from './run-in.js';
import {runnerMoveClips} from './v26/runnerMoves.js';
import {clips} from './clips.js';
// One canonical appearance drives the card and every action frame. Baking
// is deliberately confined to the loading screen; no workers during plays.
import {normalize,exportAppearance,positionPose} from './v26/appearance.js';
import {fieldSignature,rosterAppearance} from './v26/rosterAppearance.js';
import {lineups} from './arcade/bridge.js';
export const CAREER_KEY='gridiron-career-v11';
export const careerPositions={QB:'QB',RB:'RB',WR:'X',TE:'TE',OL:'LT',DL:'DL0',LB:'LB0',DB:'CB0'};
export function normalizeCareer(raw){const a=normalize(raw);if(['K','P'].includes(a.position))throw Error('Career kickers and punters are not yet supported in the live-player lab. Choose an offensive or defensive position.');a.position=positionPose(a.position).toUpperCase();return a}
export const readCareer=()=>{try{const x=JSON.parse(localStorage.getItem(CAREER_KEY)||'null');return x?normalizeCareer(x):null}catch{return null}};
export function saveCareer(a){const c=normalizeCareer(a);localStorage.setItem(CAREER_KEY,JSON.stringify(exportAppearance(c)));return c}
export function careerTarget(g,raw){
 const a=normalizeCareer(raw),r=a.position,L=lineups(g),key=careerPositions[r],side=g.sides.h;
 const p=L.off[key]||L.def[r]?.[0]||(r==='DB'?L.def.CB?.[0]:null);if(!p)throw Error('No starting '+r+' slot is available.');
 // Starting-player stand-in in this isolated lab. Never rewrite league files
 // or ratings. All shared references in the engine still point to this player.
 const all=Object.values(L.off).concat(...Object.values(L.def),side.rushers.map(([q])=>q),[side.k,side.p]).filter(Boolean);
 if(all.some(q=>q.id!==p.id&&q.num===a.number))throw Error('#'+a.number+' is already worn by a player in this lineup. Choose another jersey number.');
 return {p,a,r,team:side.team.ab||side.team,kit:'home'};
}
export function teamAppearance(a){
 const app={...a,fieldNumbers:'mapped',helmet:'standard'};
 for(const k of ['jerseyHex','pantsHex','numberHex','stripeHex','helmetHex','facemaskHex','sockHex'])delete app[k];
 return app;
}
export function applyCareer(target){
 const {p,a,r}=target;p.personality=a.personality||"Leader";p.name=a.name;p.num=a.number;p.appearance=teamAppearance(a);
 return {personality:p.personality,id:p.id,name:p.name,number:p.num,role:r,build:a.build,appearance:rosterAppearance(p,r),portrait:rosterAppearance(p,r,'portrait'),signature:fieldSignature(p,r)}
}
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const loadImage=blob=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(blob),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Cached frame page could not decode'))};im.src=url});
const openDB=()=>new Promise((resolve,reject)=>{let q=indexedDB.open('gridiron-baked-career-v11',1);q.onupgradeneeded=()=>q.result.createObjectStore('packs');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
async function cached(key){try{let db=await openDB(),q=db.transaction('packs').objectStore('packs').get(key);let data=await new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});db.close();return data}catch{return null}}
async function remember(key,meta,pages){try{let blobs=await Promise.all(pages.map(c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNG failed')),'image/png'))));let db=await openDB(),tx=db.transaction('packs','readwrite');const st=tx.objectStore('packs');/* the last few looks and kits stay (home and away both, a look changed back), not just one */let order=[];try{order=JSON.parse(localStorage.getItem('ggm_baked_keys')||'[]')}catch{/* none */}order=[key,...order.filter(k=>k!==key)];for(const k of order.slice(4))st.delete(k);localStorage.setItem('ggm_baked_keys',JSON.stringify(order.slice(0,4)));st.put({...meta,blobs},key);await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=tx.onerror=no});db.close()}catch{}}
function crop(data,w,h){let x0=w,y0=h,x1=-1,y1=-1,b=new Uint8ClampedArray(data);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(b[(y*w+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}if(x1<0)throw Error('Empty career frame');x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(w-1,x1+1);y1=Math.min(h-1,y1+1);let cw=x1-x0+1,ch=y1-y0+1,rgba=new Uint8ClampedArray(cw*ch*4);for(let y=0;y<ch;y++)rgba.set(b.subarray(((y+y0)*w+x0)*4,((y+y0)*w+x0+cw)*4),y*cw*4);return {w:cw,h:ch,ox:x0,oy:y0,rgba}}
// One bake per look at a time: the home screen's bake ahead and the kickoff's wait share it (and its progress).
const inflight=new Map(),packKey=(team,kit,profile)=>JSON.stringify(['v26',team,kit,profile.signature,profile.build]);
export function bakeCareer(team,kit,profile,progress,cachedOnly=false){
 if(cachedOnly)return bakeRaw(team,kit,profile,progress,true);
 const key=packKey(team,kit,profile);let j=inflight.get(key);
 if(!j){const ls=new Set();j={ls,last:null};j.promise=bakeRaw(team,kit,profile,(n,tot,c)=>{j.last=[n,tot];for(const f of ls)f(n,tot,c)}).finally(()=>inflight.delete(key));inflight.set(key,j)}
 if(progress){j.ls.add(progress);if(j.last)progress(...j.last)}
 return j.promise;
}
// baked and kept already? (no decode); if not, bake it now
export async function ensureBaked(team,kit,profile){if(await cached(packKey(team,kit,profile)))return true;return !!(await bakeCareer(team,kit,profile))}
async function bakeRaw(team,kit,profile,progress,cachedOnly=false){
 const key=JSON.stringify(['v26',team,kit,profile.signature,profile.build]),old=await cached(key);
 if(old){try{const pages=await Promise.all(old.blobs.map(loadImage));progress?.(old.keys.length,old.keys.length,true);return {...old,pages}}catch{/* bake it again */}}
 if(cachedOnly)return null;
 const res=await fetch((import.meta.env?.BASE_URL??"/")+"qa/pose-templates.json?v=30");if(!res.ok)throw Error('Missing pose templates');const ts=await res.json(),r=profile.role,base=['WR','DB'].includes(r)?'lean':r==='OL'?'power':'balanced';
 const source=ts[[r,base,kit].join('|')];if(!source?.length)throw Error('No pose coverage for '+r);
 const jobs=source.map(([tail,d])=>[[r,profile.number,kit,tail].join('|'),{...d,team,kit,role:r,build:profile.build,number:profile.number,skin:profile.appearance.skinTone,appearance:profile.appearance}]);
 for(let i=0;i<24;i++)jobs.push([[r,profile.number,kit,'rear',180,i].join('|'),rearPose(profile,team,kit,i)]);
 for(let stage=0;stage<4;stage++)jobs.push([[r,profile.number,kit,'cheer',0,stage].join('|'),{team,kit,role:r,build:profile.build,number:profile.number,skin:profile.appearance.skinTone,appearance:profile.appearance,ball:false,event:'celebrate'+(1+profile.number%3),eventStage:stage,yaw:0,head:0,pitch:0,roll:0}]);
 const event=['WR','TE','RB'].includes(r)?'signal':r==='DB'?'belt':null;
 if(event)for(const yaw of event==='signal'?[55,-55]:[0])for(let eventStage=0;eventStage<8;eventStage++)
 jobs.push([[r,profile.number,kit,event,yaw,eventStage].join('|'),{team,kit,role:r,build:profile.build,number:profile.number,skin:profile.appearance.skinTone,appearance:profile.appearance,ball:event==='signal',event,eventStage,yaw,head:0,pitch:0,roll:0}]);
 for(const d of [...runnerMoveClips(profile,team,kit),...clips(profile,team,kit)])jobs.push([[r,profile.number,kit,d.event,d.yaw,d.eventStage].join('|'),d]);
 const results=new Array(jobs.length),workers=[],count=jobs.length;let next=0,done=0;
 try{await new Promise((resolve,reject)=>{for(let i=0;i<2;i++){const w=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});workers.push(w);
 const send=()=>{if(next<count){let j=next++;w.postMessage({key:j,d:jobs[j][1]})}};w.onerror=e=>reject(Error(e.message||'Career sprite worker failed'));w.onmessage=({data:m})=>{try{if(m.error)throw Error(m.error);results[m.key]=crop(m.data,m.width,m.height);progress?.(++done,count,false);if(done===count)resolve();else send()}catch(e){reject(e)}};send()}})}finally{workers.forEach(w=>w.terminate())}
 const pages=[],cells=new Array(count),W=1024,H=1024;let x=0,y=0,row=0,entries=[];
 function flush(){if(!entries.length)return;let c=cv(W,y+row),ctx=c.getContext('2d');for(const [i,dx,dy] of entries){const r=results[i];ctx.putImageData(new ImageData(r.rgba,r.w,r.h),dx,dy);cells[i]={page:pages.length,x:dx,y:dy,w:r.w,h:r.h,ox:r.ox,oy:r.oy}}pages.push(c);x=y=row=0;entries=[]}
 for(const i of Array.from({length:count},(_,i)=>i).sort((a,b)=>results[b].h-results[a].h)){const r=results[i];if(x+r.w+2>W){x=0;y+=row;row=0}if(y+r.h+2>H)flush();entries.push([i,x+1,y+1]);x+=r.w+2;row=Math.max(row,r.h+2)}flush();
 const meta={keys:jobs.map(j=>j[0]),cells};await remember(key,meta,pages);return {...meta,pages}
}
