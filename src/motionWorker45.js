import {renderDescriptor} from './v26/fullEngine.js';
import {rig} from './v26/rig.js';
import {eventRig} from './v26/eventRig.js';
import {footContactPoint} from './v26/footRig.js';
import {setDetail} from './v26/raster.js';
// (every row here is a field sprite at 44 px to the unit: round shapes get as many facets as that size can show)
setDetail(44);
self.onmessage=({data:{key,d}})=>{
 try{
  const f=renderDescriptor(d);let support=null;
  if(!d.ground){
   const event=d.event?eventRig(d):null,p=event?.p||rig(d.pose,d.build,{role:d.role});
   const feet=p.legs.map((l,i)=>({i,l})).filter(({l})=>l.contact);
   if(feet.length&&!(event?.lift>.003)){const {i,l}=feet[0],q=footContactPoint(l);support={side:i,x:q[0],y:q[1]}}
  }
  // Crop to the figure and hand back a ready-to-draw bitmap where the browser can make one here, so the page
  // never scans pixels or builds a canvas per frame mid-play (that was the stutter).
  if(typeof createImageBitmap==='function'&&typeof ImageData!=='undefined'){
   const a=f.data,W=f.width,H=f.height;let x=W,y=H,right=-1,bottom=-1;
   for(let v=0;v<H;v++){const row=v*W*4;for(let u=0;u<W;u++)if(a[row+u*4+3]){if(u<x)x=u;if(u>right)right=u;if(v<y)y=v;bottom=v}}
   if(right<0){self.postMessage({key,error:'empty motion'});return}
   const w=right-x+1,h=bottom-y+1;
   createImageBitmap(new ImageData(a,W,H),x,y,w,h).then(bitmap=>self.postMessage({key,bitmap,ox:x,oy:y,w,h,support,contactOffset:f.contactOffset},[bitmap]),()=>self.postMessage({key,width:W,height:H,data:a.buffer,support,contactOffset:f.contactOffset},[a.buffer])); /* (no bitmaps here: the page crops it, as before) */
   return;
  }
  self.postMessage({key,width:f.width,height:f.height,data:f.data.buffer,support,contactOffset:f.contactOffset},[f.data.buffer]);
 }catch(e){self.postMessage({key,error:String(e)})}
};
