import {rig,twoBone,add} from './v26/rig.js';
import {lookFor} from './v26/groundContact.js';
import {renderPlayer} from './v26/player.js';
import {native} from './v26/fullEngine.js';
export const names=['Move the chains','Feed me','Salute','Chest tap & point','Airplane','Robot','Double fist pump','Rock the baby'];
export const styles={Steady:[2,7,.91,.52],Leader:[0,6,1,.85],Showboat:[1,5,1.14,1.08],Spark:[3,4,1.08,.96]};
let seed=1+Math.floor(Math.random()*2147483646);
try{const key='gridiron-style-seed-38';seed=Number(localStorage.getItem(key))||seed;localStorage.setItem(key,String(seed))}catch{}
export function personality(p){
 let h=seed;for(const ch of String(p?.id||p?.name||''))h=Math.imul(h^ch.charCodeAt(0),16777619);
 const style=Object.hasOwn(styles,p?.personality)?p.personality:Object.keys(styles)[(h>>>13)&3];
 const [down,dance,tempo,energy]=styles[style];
 return {style,down,dance,tempo,energy,beat:(h>>>8)%7*.09};
}
export function pose(pf,team,kit,key,j,dir=1){
 const p=rig('model_stand',pf.build,{role:pf.role}),u=j/5,a=Math.min(1,u*2),v=Math.cos(u*2*Math.PI),s=Math.sin(u*2*Math.PI);
 p.ball=null;p.headTurn=key===0||key===3?dir*25*a:12*s;
 if(key===8){p.headAxis=[0,.69,.724];p.headTurn=0}
 p.arms.forEach((arm,i)=>{
  const d=i?1:-1,main=d===dir;
  let h=[d*.09,.13,-.54];
  switch(key){
   case 8:h=[d*.06,.17,-.57];break;
   case 0:h=main?[d*(.78*a-.21),.27,.07-.16*(1-a)]:[-d*.13,.23,-.21];break;
   case 2:if(main)h=[d*.05,.23,-.37+.62*a];break;
   case 1:h=main?[-d*.18,.31,-.28+.23*(1-Math.cos(u*3*Math.PI))]:[-d*.11,.34,-.28];break;
   case 3:if(main)h=u<.6?[-d*.23,.22+.12*v,-.12]:[d*.48,.30,.18];break;
   case 4:h=[d*.58,.035,.18*d*s];break;
   case 5:h=[d*.28,.26+.17*d*v,.27*d*v-.06];break;
   case 6:h=[d*.12,.22,.27-.26*Math.cos(u*4*Math.PI)];break;
   case 7:h=[-d*.32+.19*v,.32,-.23+d*.10*v];break;
  }
  const [elbow,hand]=twoBone(arm.shoulder,add(arm.shoulder,h),.315,.275,[d*.65,-.18,key===5?-.15:-.65]);
  Object.assign(arm,{elbow,hand,open:[2,4,5,7].includes(key),handIntent:'press',relaxed:false});
 });
 if(key===4||key===5){
  const leg=p.legs[s>0?1:0];
  const [knee,ankle]=twoBone(leg.hip,add(leg.ankle,[0,key===5?.12:-.14,Math.abs(s)*.19]),.451,.442,[0,1,0]);
  Object.assign(leg,{knee,ankle});
 }
 return new Uint8ClampedArray(renderPlayer(lookFor(pf),{...native,team,kit,pose:p.name,yaw:key===8?-32:key<4?dir*22:14*s,elevation:8,rigOverride:p}).data);
}
const banks=new Map(),bags=new Map();
let worker,queue=[],wake,active=false;
export function defeated(team){
 return [...banks].filter(([k])=>k.startsWith(team+'|')&&k.endsWith(':8:0')).map(([,v])=>v[0].c);
}
export function resetBags(){bags.clear()}
export function prepareMoves(profiles,cv){
 worker?.terminate();active=false;wake=null;banks.clear();resetBags();queue=[];
 if(typeof Worker==='undefined')return;
 const list=[...profiles].filter(([,p])=>['WR','TE','QB','RB','DB'].includes(p.role)||p.personality).sort((a,b)=>Number(!!b[1].personality)-Number(!!a[1].personality));
 for(let i=0;i<10;i++)for(const [id,p] of list){
  const sig=personality(p),keys=[sig.down,sig.dance,...[0,1,2,3,4,5,6,7].filter(x=>x!==sig.down&&x!==sig.dance),0,3],key=keys[i];
  if(p.role==='DB'&&key<4)continue;
  let rtl=globalThis.matchMedia?.('(pointer: coarse)')?.matches;try{const pref=localStorage.getItem('arcade_dir');if(pref==='rtl'||pref==='ltr')rtl=pref==='rtl'}catch{}
  const dir=(rtl?-1:1)*(i>=8?-1:1);
  queue.push({id,p,key,dir,waiting:i>=2&&!p.personality&&!(i>=8&&key===sig.down)});
 }
 const staged=new Set();
 for(const [id,p] of list)if(!staged.has(p.id)&&p.role==='WR'&&[...staged].filter(x=>x.startsWith(id.split('|')[0])).length<3){
  staged.add(p.id);queue.unshift({id,p,key:8,dir:1});
 }
 queue.sort((a,b)=>Number(!!b.p.personality)-Number(!!a.p.personality));
 function run(){
  active=false;
  if(!queue.length){worker.terminate();return}
  if(queue[0].waiting)return;
  active=true;worker.postMessage(queue.shift());
 }
 wake=run;
 try{
  worker=new Worker(new URL('./bake38.js',import.meta.url),{type:'module'});
  worker.onerror=()=>worker.terminate();
  worker.onmessage=({data:{id,key,frames,dir}})=>{
   if(frames){
    const atlas=cv(frames.length*96,112),ctx=atlas.getContext('2d'),cells=[];
    frames.forEach((data,j)=>{ctx.putImageData(new ImageData(data,144,136),96*j-24,0,24,0,96,112);cells.push({c:{atlas,x:96*j,y:0,w:96,h:112,ox:24,oy:0}})});
    if(banks.size>=72){
     const oldest=[...banks.keys()].find(k=>!k.endsWith(':8:0'));
     if(oldest)banks.delete(oldest);
    }
    banks.set(id+':'+key+':'+([0,3].includes(key)?dir:0),cells);
   }
   run();
  };run();
 }catch{queue=[]}
}
export function chooseMove(id,sig,td,dir){
 const bucket=id.split('|')[0]+td;
 const old=td?['celebrate1','celebrate2','celebrate3','bow','flex']:['signal'];
 const choices=old.concat((td?[4,5,6,7]:[0,1,2,3]).filter(k=>cells(id,k,dir)));
 const fav=td?sig.dance:sig.down;
 const at=queue.findIndex(x=>x.id===id&&x.key!==8&&(td?x.key>=4:x.key<4)&&(![0,3].includes(x.key)||x.dir===dir));
 if(at>=0){
  const job=queue.splice(at,1)[0];job.waiting=false;queue.unshift(job);
  if(!active)wake?.();
 }
 let bag=bags.get(bucket)||[];
 let free=choices.filter(x=>!bag.includes(x));
 if(!free.length){bag=bag.slice(-1);free=choices.filter(x=>!bag.includes(x))}
 let move=free.includes(fav)?fav:free[Math.floor(Math.random()*free.length)]??old[0];
 bags.set(bucket,[...bag,move].slice(-choices.length));
 return move;
}
export function cells(id,k,dir){return banks.get(id+':'+k+':'+([0,3].includes(k)?dir:0))}
