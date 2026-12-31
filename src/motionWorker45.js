import {renderDescriptor} from './v26/fullEngine.js';
import {rig} from './v26/rig.js';
import {eventRig} from './v26/eventRig.js';
import {footContactPoint} from './v26/footRig.js';
self.onmessage=({data:{key,d}})=>{
 try{
  const f=renderDescriptor(d);let support=null;
  if(!d.ground){
   const event=d.event?eventRig(d):null,p=event?.p||rig(d.pose,d.build,{role:d.role});
   const feet=p.legs.map((l,i)=>({i,l})).filter(({l})=>l.contact);
   if(feet.length&&!(event?.lift>.003)){const {i,l}=feet[0],q=footContactPoint(l);support={side:i,x:q[0],y:q[1]}}
  }
  self.postMessage({key,width:f.width,height:f.height,data:f.data.buffer,support,contactOffset:f.contactOffset},[f.data.buffer]);
 }catch(e){self.postMessage({key,error:String(e)})}
};
