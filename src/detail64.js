import {material,tube,ellipsoid} from './v26/raster.js'
import {HAIR_COLORS,EQUIPMENT_COLORS} from './v26/appearance.js'
const axis=[[1,0,0],[0,1,0],[0,0,1]]
// Four independently curved fingers around a 36 mm shaft, opposed thumb underneath.
export function wrapBar(mesh,r,glove,bar){
 const side=r.side==='right'?-1:1
 const [_,y,z]=bar.center,x=side*.34
 const P=(i,j,k)=>[x+i*side,y+j,z+k]
 const bulb=(p,w,d,h)=>ellipsoid(mesh,p,...axis,w,d,h,glove,12,8)
 bulb(P(0,-.026,-.018),.048,.023,.033)
 tube(mesh,[r.hand,P(0,-.028,-.021)],.033,glove,12)
 for(let j=0;j<4;j++){
  const offset=(j-1.5)*.022
  const pts=[P(offset,-.033,-.019)]
  for(let t=0;t<=9;t++){
   const a=Math.PI*(1-t*(1.35-.025*j)/9)
   pts.push(P(offset,.029*Math.cos(a),.029*Math.sin(a)))
  }
  tube(mesh,pts,.0104,glove,8)
  bulb(pts[4],.011,.012,.011)
  bulb(pts.at(-1),.0105,.011,.011)
 }
 const thumb=[P(-.025,-.03,-.032),P(-.046,-.012,-.033),P(-.044,.012,-.03),P(-.02,.029,-.02)]
 tube(mesh,thumb,.013,glove,10);bulb(thumb.at(-1),.014,.012,.011)
 return {mode:'bar',center:P(0,0,0)}
}
export function face60({mesh,a,H,E,axes,skin,shade}){
 const hair=material(HAIR_COLORS[a.hairColor]||'#281d18','cloth')
 const beard=material(HAIR_COLORS[a.facialHairColor]||'#271a12','cloth')
 const ink=material('#211a20'),ivory=material('#eee7d7'),lip=material('#6f4032')
 const oval=a.faceShape==='oval',width=oval?.077:a.faceShape==='angular'?.082:.091
 const ball=(x,y,z,w,d,h,m)=>E(H(x,y,z),w,d,h,m,axes,14,9)
 const line=(pts,r,m)=>tube(mesh,pts.map(p=>H(...p)),r,m,8)
 ball(0,.035,-.061,width,.083,.072,skin)
 ball(0,.074,-.084,width*.71,.05,.043,skin)
 const full=['full-beard','short-beard','stubble'].includes(a.facialHair)
 const chin=full||a.facialHair==='goatee'
 const fur=a.facialHair==='stubble'?shade:beard
 for(const s of [-1,1]){
  ball(s*.103,.005,-.012,.019,.018,.033,skin)
  ball(s*.109,.016,-.012,.01,.009,.019,shade)
  ball(s*.04,.114,.014,.023,.008,.011,ivory)
  ball(s*.039,.121,.014,.010,.006,.011,ink)
  line([[s*.016,.123,.036],[s*.047,.114,.043],[s*.065,.101,.039]],.0075,hair)
  if(full)line([[s*.089,.043,-.024],[s*.078,.063,-.061],[s*width*.7,.075,-.089],[s*.037,.09,-.109],[0,.098,-.115]],a.facialHair==='full-beard'?.023:.014,fur)
  if(chin)line([[s*.031,.113,-.068],[s*.027,.113,-.093],[0,.114,-.104]],.012,fur)
  if(a.facialHair!=='none'&&a.facialHair!=='stubble')line([[0,.126,-.042],[s*.024,.12,-.046],[s*.034,.113,-.052]],.007,beard)
 }
 ball(0,.122,-.06,.029,.005,.006,ink)
 ball(0,.12,-.07,.021,.005,.004,lip)
 if(/braids|dreadlocks|twists|waves/.test(a.hairStyle)){
  for(let i=-4;i<=4;i++){
   const x=i*.022,l=Math.sqrt(1-(x/.12)**2),p=[]
   for(let j=0;j<=10;j++){const t=.13+j*.29;p.push([x,.126*l*Math.cos(t)-.009,.062+.092*l*Math.sin(t)])}
   if(/dreadlocks|twists/.test(a.hairStyle))p.push([x,-.125*l,-.067],[x,-.12*l,-.13+.02*Math.cos(i)])
   line(p,a.hairStyle==='waves'?.006:.011,hair)
  }
 }
 if(/curly-top|afro/.test(a.hairStyle))for(let i=0;i<33;i++){
  const t=i*2.4,u=Math.sqrt((i+.5)/33),r=a.hairStyle==='afro'?.132:.112
  ball(r*u*Math.cos(t),r*u*Math.sin(t),.08+r*.78*Math.sqrt(1-u*u),.026,.026,.029,hair)
 }
 if(a.headband&&a.headband!=='none'){
 const pts=[];for(let i=0;i<=28;i++)pts.push([.111*Math.cos(i*Math.PI/14),.122*Math.sin(i*Math.PI/14),.063])
 line(pts,.012,material(EQUIPMENT_COLORS[a.headbandColor]||'#eeeef3'))
 }
}
