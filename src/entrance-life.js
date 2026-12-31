import {drawScenePerson} from './scene-people.js';

// The run-in uses lateral yards and distance from the back of the first end zone.
export function stadiumCast(ctx,cam,cut,W,actors){
 const tag=kit=>({ab:(cut.kit===kit?cut:cut.cast?.find(a=>a.kit===kit))?.team});
 const home=tag('home'),away=tag('away');
 const add=(x,z,draw)=>{
  const [dx,d]=cam.local(x,z);
  if(d>2&&Math.abs(dx)<d*W/(2*cam.focal)+2)actors.push({depth:d,draw});
 };
 function crew(x,z,name,team=null,slot=0){
  if(Math.abs(x)>27&&Math.sign(x)===cut.homeSide&&Math.abs(z-cam.entryZ)<4)return;
  add(x,z,()=>{
   const pos=cam.project(x,z),scale=cam.focal/cam.local(x,z)[1];
   const sideline=Math.abs(x)>27;
   const face=sideline?-Math.sign(x)*cam.right[0]:Math.sign(60-z)*cam.right[1];
   const rear=sideline?-Math.sign(x)*cam.forward[0]>0:Math.sign(60-z)*cam.forward[1]>0;
   const view={s:scale*1.76/3.3,fx:1,toScreen:()=>pos};
   ctx.fillStyle='#041d184d';ctx.beginPath();ctx.ellipse(...pos,.39*scale,.075*scale,0,0,Math.PI*2);ctx.fill();
   drawScenePerson(ctx,view,team,team===away,name,35.2+slot*3.6,rear?1:-1,face<0?-1:1,1);
  });
 }
 for(const side of [-1,1]){
  const club=side>0?home:away;
  for(let i=0;i<23;i++){
   const z=39+i*1.9;
   crew(side*(31.6+i%3*.36),z,'stand_helmet_'+(i%2+1),club,i%9);
   if(i%4===1)crew(side*30.4,z+.45,i%8===1?'coach_idle_1':'coordinator_idle',club);
  }
  for(const z of [15,28,91,103])crew(side*29.6,z,z%2?'cam_stand':'photographer_kneel');
  for(const z of [0,120]){
   const out=z?1:-1;
   for(const x of [6,12,19,24])crew(side*x,z+out*(x%2?4:2.7),x===19?'cam_stand':x===24?'sec_jacket':'photographer_kneel');
  }
 }
 for(const z of [0,120]){
  const out=z?1:-1,b=z+2.05*out;
  function bar(a,c,width,color){
   const da=cam.local(...a)[1],db=cam.local(...c)[1];
   if(Math.min(da,db)<.8)return;
   actors.push({depth:(da+db)/2,draw(){
    ctx.beginPath();ctx.moveTo(...cam.project(...a));ctx.lineTo(...cam.project(...c));
    ctx.lineWidth=Math.max(1.8,width*cam.focal*2/(da+db));ctx.strokeStyle=color;ctx.stroke();
   }});
  }
  const gold='#ffcf28';
  bar([0,b,0],[0,b,2.08],.86,cut.homeColor||'#173063');
  bar([0,b,2],[0,b,2.8],.28,gold);
  bar([0,b,2.8],[0,z,3.33],.28,gold);
  bar([-3.08,z,3.33],[3.08,z,3.33],.19,gold);
  for(const x of [-3.08,3.08]){
   bar([x,z,3.33],[x,z,10.28],.16,gold);
   bar([x,z,10.28],[x+.75,z,10.22],.13,'#ff4922');
  }
 }
}
