import {renderDescriptor} from './v26/fullEngine.js';
export async function truckSheet(profile,team,kit,factory,yieldFrame=()=>new Promise(r=>setTimeout(r,0))){
 const c=factory(96*8,104*2),g=c.getContext('2d');
 for(let row=0;row<2;row++)for(let stage=0;stage<8;stage++){
  const f=renderDescriptor({...profile,team,kit,skin:profile.appearance.skinTone,event:'truck',eventStage:stage,yaw:row?75:-75,ball:true,head:0,pitch:0,roll:0});
  const im=g.createImageData(144,136);im.data.set(f.data);
  g.putImageData(im,stage*96-24,row*104-12,24,12,96,104);
  await yieldFrame();
 }
 return c;
}
