import {createCombineScout,drawCone,drawCombineAthlete} from './combineAnimation64.js'
import {pixText} from './arcade/pixfont.js'
const cache=new Map()
export function venue(c,k,offset=0){
 if(!cache.has(k))cache.set(k,bake(k))
 c.imageSmoothingEnabled=false
 const b=cache.get(k)
 if(k!=='forty'){c.drawImage(b,0,0,320,168);return}
 // Keep the clock centred while the track and sideline scroll together.
 c.drawImage(b,0,0,640,119,0,0,320,59.5)
 const dx=Math.round(offset*2)%640
 c.drawImage(b,dx,119,640-dx,217,0,59.5,320-dx/2,108.5)
 if(dx)c.drawImage(b,0,119,dx,217,320-dx/2,59.5,dx/2,108.5)
}
function bake(k){
 const b=Object.assign(document.createElement('canvas'),{width:640,height:336}),c=b.getContext('2d')
 const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
 const label=(s,x,y,z,f)=>pixText(c,s,x,y,z,f,'center')
 const lime='#c5ff48',white='#ecfffa',gym=k==='bench',end=k==='cone'?76:143
 let seed=761;const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 box(0,0,640,336,'#0c192b')
 for(let x=0;x<640;x+=40){
  box(x,0,2,41,'#39506b')
  for(let i=0;i<20;i++){box(x+i,i,2,2,'#2b4358');box(x+38-i,i,2,2,'#2b4358')}
 }
 for(let y=23;y<end-22;y+=9){
  box(0,y,640,1,'#334d66')
  for(let x=0;x<640;x+=6){
   if(x%82<10||rnd()<.22)continue
   box(x,y-3,5,6,['#273e5a','#314560','#40597a','#233247','#697480','#5c3543','#214a71'][~~(rnd()*7)])
   box(x+1,y-6,3,3,rnd()<.45?'#956954':'#ceb399')
   box(x,y-7,4,2,'#182333')
  }
 }
 for(let x=0;x<640;x+=82){box(x,17,8,end-37,'#19283f');for(let y=20;y<end-24;y+=5)box(x,y,8,1,'#4a6177')}
 for(const y of [end-23,47]){
 box(0,y-5,640,2,'#8a9ab0');box(0,y,640,22,'#0b1826');box(0,y,640,2,'#627f8e')
 for(let x=0;x<640;x+=160){if(y===47&&(x===160||x===320))continue;
 label(y===47?'INDIANAPOLIS':'GRIDIRON GM',x+81,y+8,1,y===47?white:lime)
 for(let j=0;j<4;j++)for(let i=0;i<9;i++)box(x+7+6*j-(i>>1),y+7+i,3,1,y===47?'#7895bb':lime)
 }}
 for(let x=12;x<640;x+=90){
 let g=c.createRadialGradient(x+22,10,1,x+22,10,58);g.addColorStop(0,'#ddfaffbb');g.addColorStop(1,'#71baff00');box(x-40,0,125,70,g)
 for(let i=0;i<9;i++)for(let j=0;j<2;j++)box(x+5*i,6+j*5,4,4,white)
 }
 box(214,0,212,78,'#0a1320');box(218,2,204,72,'#40546d');box(220,3,200,69,'#0e2234')
 for(let i=0;i<70;i+=3)box(220,i+3,200,1,'#1a2e40')
 label('COMBINE',320,14,4,white);label('G R I D I R O N',320,52,1,lime)
 for(let x of [222,407])for(let j=0;j<5;j++)box(x,14+j*9,10,5,lime)
 box(0,end,640,336-end,gym?'#344254':'#28684e')
 for(let i=0;i<10;i++)box(i*72-20,end,36,210,gym?'#ffffff05':'#ffffff09')
 for(let j=0;j<4500;j++)box(~~(rnd()*640),end+~~(rnd()*190),1+~~(rnd()*4),2,rnd()<.5?'#0e1c2622':'#cdffeb12')
 box(0,end,640,12,'#14243288');box(0,end+28,640,3,'#e5f7df')
 if(gym){
 box(62,181,516,143,'#101825');box(66,185,508,135,'#53677a');box(68,187,504,131,'#222f3a')
 for(let i=0;i<4;i++)box(69+i*125,187,1,131,'#18202c')
 for(let x of [36,604]){box(x-3,92,6,128,'#818f9c');for(let y of [122,162,202]){for(let r of [18,14,10]){c.fillStyle=r===14?'#394b62':'#101724';c.beginPath();c.arc(x,y,r,0,7);c.fill()}box(x-3,y-3,6,6,white)}}
 }else{
 for(let x=16;x<640;x+=24)for(let y of [end+42,310])box(x,y,3,7,'#d0eaca99')
 box(0,301,640,2,'#e2f4dcaa')
 if(k!=='forty'&&k!=='cone') for(let x=0;x<640;x+=96)box(x,end+32,2,160,'#d9f4ef33')
 }
 for(let x of k==="cone"?[20,611]:gym?[101,532]:[20,130,151,455,478,621]){
 c.drawImage(createCombineScout(x%2?'#bdd2df':'#243650',x%3?'#a66848':'#e1b78c'),x-13,end-(k==="forty"?24:33),26,k==="forty"?44:53)
 }
 return b
}
