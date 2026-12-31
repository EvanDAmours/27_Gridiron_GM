import {drawEntranceWeather} from './weather44.js';
// Repeatable grass grain in ground coordinates. Only the near field needs
// individual blades. Project a scan band at a time instead of per blade.
let grass,ready;
export function warmTurf(){
 if(!grass&&typeof Image!=="undefined"){grass=new Image();grass.src=(import.meta.env?.BASE_URL??"/")+"qa/turf24.webp?v=30";ready=grass.decode?.().catch(()=>{})}
 return ready;
}
warmTurf();
export function grain(ctx,cam,W,H){
 warmTurf();if(!grass?.naturalWidth)return;
 const [ox,oz]=cam.local(0,0),density=32;
 const wrap=(v,m)=>v-m*Math.floor(v/m);
 const start=cam.horizon+H*.115,end=H*.94;
 ctx.save();const opacity=ctx.globalAlpha;ctx.imageSmoothingEnabled=true;
 for(let y=start;y<end;){
  const step=Math.max(H/145,(y-cam.horizon)*.024);
  const near=cam.eyeHeight*cam.focal/(y+step-cam.horizon),far=cam.eyeHeight*cam.focal/(y-cam.horizon);
  const px=cam.focal/((near+far)*.5*density),sx=wrap(-ox*density-W/(2*px),2048);
  const sy=wrap((oz-far)*density,256),sh=(far-near)*density;
  ctx.globalAlpha=opacity*.22*Math.min(1,(y-start)/(.18*H));
  for(let x=-sx*px;x<W;x+=2048*px){
   const h=Math.min(sh,256-sy),dh=step*h/sh;
   ctx.drawImage(grass,0,sy,2048,h,x,y,2048*px,dh+.25);
   if(sh>h)ctx.drawImage(grass,0,0,2048,sh-h,x,y+dh,2048*px,step-dh+.25);
  }
  y+=step;
 }
 ctx.restore();
}
// Block numerals with a painted edge, projected in the same plane as the lines.
import {figures,arrow,ink} from './field-type.js';
function digits(ctx,cam,polygon,x,z,side,value){
 const run=(col,r,width)=>{
  const a=x+side*(r-4.5)/3,b=z+side*(col-7.5)*.235;
  const u=side*.34,v=side*(width*.235+.005);
  polygon(ctx,cam,[[a,b],[a+u,b],[a+u,b+v],[a,b+v]],ink);
 };
 for(const row of figures.get(+value))run(row[0]+(row[0]>=7?2:0),row[1],row[2]);
 const d=Math.sign(z-60)*side;
 if(d)arrow.forEach((w,r)=>run(d>0?16:-1-w,2+r,w));
}
export function field(ctx,cam,W,H,cut,polygon,line){
 ctx.fillStyle='#285f42';ctx.fillRect(0,0,W,H);
 for(let z=0;z<120;z+=5){
  const color=z<10||z>=110?cut.homeColor||'#204180':z%10?'#35784b':'#2c6e44';
  polygon(ctx,cam,[[-26.66,z],[26.66,z],[26.66,z+5],[-26.66,z+5]],color);
 }
 grain(ctx,cam,W,H);
 const white='#ebeee0';
 for(const s of [-1,1]){
  const band=(a,b,color)=>polygon(ctx,cam,[[s*a,0],[s*b,0],[s*b,120],[s*a,120]],color);
  band(26.65,34,'#426a53');band(26.65,28.45,white);band(28.45,28.62,cut.homeColor||'#234582');
  for(let z=0;z<120;z+=2)line(ctx,cam,[s*30.1,z],[s*30.1,z+1],white,.12);
  for(let z=20;z<=100;z+=10){
   const [x,depth]=cam.local(s*16.7,z);
   if(depth>1&&Math.abs(x)<depth*W/(2*cam.focal)+3)digits(ctx,cam,polygon,s*16.7,z,s,String(Math.min(z-10,110-z)));
  }
 }
 for(let z=10;z<=110;z+=5){
  line(ctx,cam,[-26.65,z],[26.65,z],white,z===10||z===110?.25:.115);
  for(const s of [-1,1]){
   for(let j=1;j<5&&z<110;j++){
    line(ctx,cam,[s*3.08,z+j],[s*3.75,z+j],white,.1);
    line(ctx,cam,[s*25.25,z+j],[s*25.92,z+j],white,.1);
   }
   line(ctx,cam,[s*3.08,z-.28],[s*3.08,z+.28],white,.09);
  }
 }

 drawEntranceWeather(ctx,cam,W,H,cut.wx);
 const shade=ctx.createLinearGradient(0,cam.horizon,0,H);
 shade.addColorStop(0,'#0e253e68');shade.addColorStop(.45,'#152c3100');shade.addColorStop(1,'#021e3052');
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
}
