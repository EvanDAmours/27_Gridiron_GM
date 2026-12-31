import {pose} from './gestures38.js';
self.onmessage=({data:{id,p,key,dir}})=>{
 const [team,kit]=id.split('|');
 try{
  const frames=Array.from({length:key===8?1:6},(_,j)=>pose(p,team,kit,key,j,dir));
  self.postMessage({id,key,frames,dir},frames.map(x=>x.buffer));
 }catch{self.postMessage({id,key,dir})}
};
