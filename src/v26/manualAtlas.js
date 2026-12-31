// Interactive snaps can branch away from the precomputed exact timeline.
// Resolve a missing background pose from the SAME player's kit, body, gear and ball state.
// Critical QB release, receiving, possession and contact frames remain exact live renders.
import {parseBlendPose} from './rig.js';
const angle=(a,b)=>Math.abs((((a-b)+540)%360)-180);
const poseInfo=(p)=>{
 const b=parseBlendPose(p);if(b){const q=poseInfo(b.step>=3?b.to:b.from);return {...q,blend:true}}
 const m=/^(.*?)(?:_(\d+))?$/.exec(p||'');let family=m[1],phase=Number(m[2]||0);
 let group=family;
 if(/^(runhuman|runjog|runaccel|runsprint)(?:_ball)?$/.test(family))group=family.endsWith('_ball')?'runball':'run';
 else if(/^(ready_|stance_|cb_ready|idle|qb_presnap|wr_presnap|qb_scan|wr_watch)/.test(family))group='ready';
 else if(/^(block_|engage|pass_set|rush)/.test(family))group='block';
 else if(/^(backpedal|cb_pedal|cb_shuffle|cb_drive|cb_)/.test(family))group='coverage';
 else if(/^(brakestep|cut|plant|turn)/.test(family))group='transition';
 return {family,phase,group}
};
const identity=d=>[d.role,d.build,d.skin,d.number,d.kit,!!d.ball,JSON.stringify(d.appearance)].join('|');
const groupCost=(a,b)=>a.family===b.family?0:a.group===b.group?12:(['run','transition','coverage'].includes(a.group)&&['run','transition','coverage'].includes(b.group))?29:74;
const delta=(a,b)=>Math.abs((a||0)-(b||0));
export class ManualAtlas {
 constructor(cache){this.cache=cache;this.rows=new Map();this.aliases=new Map();this.created=0;for(const [k,c] of cache){this.add(k,JSON.parse(k),c)}}
 add(k,d,c){if(d.pair||d.side)return;let id=identity(d);if(!this.rows.has(id))this.rows.set(id,[]);this.rows.get(id).push({k,d,c,p:poseInfo(d.pose)})}
 nearest(k,d,strict=false){
  k=(strict?"critical:":"")+k;
  if(this.aliases.has(k))return this.aliases.get(k);
  const p=poseInfo(d.pose),candidates=this.rows.get(identity(d))||[];let best=null,min=Infinity;
  for(const q of candidates){
   const v=q.d;
   if(strict&&(p.family!==q.p.family||angle(d.yaw,v.yaw)>15||delta(p.phase,q.p.phase)>1||d.special!==v.special||!!d.ground!==!!v.ground||delta(d.ground,v.ground)>1||!!d.receive!==!!v.receive||(d.receive&&(d.receive[0]!==v.receive[0]||delta(d.receive[1],v.receive[1])>1))||!!d.line!==!!v.line))continue;
   let s=groupCost(p,q.p)+angle(d.yaw,v.yaw)*.36+delta(d.head,v.head)*.09+delta(d.look,v.look)*.07+delta(d.pitch,v.pitch)*.35+delta(d.roll,v.roll)*.25;
   if(p.family===q.p.family){let a=delta(p.phase,q.p.phase);if(p.group==='run'||p.group==='runball'){const n=p.family.startsWith('runsprint')?24:12;a=Math.min(a,Math.abs(n-a))}s+=a*.88}
   if(!!d.line!==!!v.line)s+=30;
   if(d.line&&v.line)s+=(d.line[0]===v.line[0]?0:19)+delta(d.line[1],v.line[1])*1.7+delta(d.line[3],v.line[3])*3;
   if(!!d.ground!==!!v.ground)s+=55;
   if(!!d.receive!==!!v.receive)s+=40;
   if(d.special!==v.special)s+=18;
   if(s<min){min=s;best=q.c}
  }
  // Do not retain negative search results; an exact live render may add a new candidate.
  if(strict&&min>9)return null;
  if(best){if(this.aliases.size>2000)this.aliases.clear();this.aliases.set(k,best)}
  return best
 }
}
