import {face60,wrapBar} from './detail64.js'
import {combinePose55,combineCounts} from './combineRig64.js';
import {buildPlayer} from './v26/player.js';
import {normalize} from './v26/appearance.js';
import {renderMesh,material,tube,ellipsoid,patch,loft} from './v26/raster.js';
import {add} from './v26/rig.js';
let shared
export function renderCombine55({appearance,kind,u,dir}){
 const mode=kind
 if(kind==='passer'||kind==='feed')kind='throw'
 if(kind==='tip'){kind='receive';u=(16+Math.round(8*u))/31}
 if(kind==='wrReceive')kind='receive'
 const a=normalize({...appearance,position:appearance.position||'WR',fieldNumbers:'mapped',fieldJewellery:'on'}),{p,bar}=combinePose55(kind,u,{...a,tip:mode==='tip',routeSide:mode==='wrReceive'?-dir:1,keepBall:mode==='wrReceive'}),bench=kind==='bench';
 const cone=!bench&&Math.abs(dir)!==1
 const scale=bench?147:cone?74:kind==="run"||kind==="crouch"?180:kind==="throw"||kind==="receive"||kind==="stand"?143:120
 const yaw=mode==='passer'?dir*151:mode==='feed'?-52:kind==='receive'?dir*73:bench?43:cone?dir:dir*(kind==='throw'?43:kind==='catch'?49:kind==='stand'?38:kind==='run'?73:56)
 const opts={combineFace:face60,combineGrip:bench?(m,r,g)=>wrapBar(m,r,g,bar):null,width:Math.ceil((bench?3.25:2.9)*scale),height:Math.ceil((bench?2.35:3.15)*scale),scale,anchorX:Math.round((bench?1.75:1.45)*scale),anchorY:Math.round((bench?1.85:2.44)*scale),yaw,elevation:bench?21:cone?36:7,hybridField:!cone&&!bench,retroStyle:'refined',helmetless:true,withoutBall:!p.ball,team:{clr:a.jerseyHex||'#8b93a1',ac:a.numberHex||'#ffffff'},pose:p.name,rigOverride:p};
 // The non-hybrid camera projection leaves mesh coordinates untouched.
 const token=cone?kind+u+JSON.stringify(a):null
 const model=token&&token===shared?.token?shared.model:buildPlayer(a,opts)
 shared=cone?{token,model}:null
 const {mesh,rig:actual}=model
 if(bench){
  const steel=material('#a3b3bd','metal'),frame=material('#566978','metal'),pad=material('#24313c','cloth'),edge=material('#0c1721','rubber'),weight=material('#242b35','rubber');
  const box=(cx,cy,cz,w,d,h,m)=>{const a=[cx-w/2,cy-d/2,cz-h/2],b=[cx+w/2,cy-d/2,cz-h/2],c=[cx+w/2,cy+d/2,cz-h/2],e=[cx-w/2,cy+d/2,cz-h/2],A=add(a,[0,0,h]),B=add(b,[0,0,h]),C=add(c,[0,0,h]),E=add(e,[0,0,h]);patch(mesh,A,B,C,E,m);patch(mesh,e,c,b,a,m);patch(mesh,a,b,B,A,m);patch(mesh,b,c,C,B,m);patch(mesh,c,e,E,C,m);patch(mesh,e,a,A,E,m)};
  // Flat rectangular pads support the upper back, hips and head.
  box(0,-.375,.427,.32,1.15,.054,edge)
  box(0,-.375,.48,.33,1.16,.066,pad)
  box(0,-.375,.25,.06,1.05,.08,frame)
  for(const y of [-.79,.065]){
   box(0,y,.238,.06,.065,.39,frame)
   box(0,y,.038,.57,.075,.06,frame)
   for(const side of [-1,1])box(side*.26,y,.018,.073,.091,.036,edge)
  }
  const accent=material('#e85532','rubber'),rim=material('#424d5b','rubber')
  const [,by,bz]=bar.center
  tube(mesh,bar.ends,.015,steel,14)
  for(const side of [-1,1]){
   const x=.51*side
   box(x,-.87,.59,.054,.059,1.15,frame)
   box(x,-.87,.035,.08,.53,.062,frame)
   for(const y of [-1.10,-.64])box(x,y,.018,.10,.085,.036,edge)
   box(x,-.87,1.16,.058,.064,.044,edge)
   for(let j=0;j<9;j++)box(x,-.839,.50+j*.061,.018,.005,.021,edge)
   box(x,-.788,1.047,.061,.161,.036,steel)
   box(x,-.713,1.073,.061,.028,.07,steel)
   box(x,-.781,1.069,.063,.096,.012,edge)
   const sleeve=(a,b,r,m)=>tube(mesh,[[side*a,by,bz],[side*b,by,bz]],r,m,16)
   sleeve(.59,.884,.024,steel)
   sleeve(.58,.62,.044,frame)
   for(const offset of [.655,.727]){
    const cx=side*offset
    loft(mesh,[cx-.034,by,bz],[cx+.034,by,bz],[[0,.168,.168],[.10,.177,.177],[.90,.177,.177],[1,.168,.168]],weight,{ref:[0,1,0],sides:32})
    sleeve(offset+.033,offset+.036,.141,rim)
    sleeve(offset+.036,offset+.039,.129,weight)
   }
   sleeve(.766,.778,.054,steel)
   sleeve(.778,.812,.041,accent)
   sleeve(.881,.888,.021,edge)
  }
 }
 const f=renderMesh(mesh,opts),r=opts.yaw*Math.PI/180,e=opts.elevation*Math.PI/180;
 const project=([x,y,z])=>{if(opts.hybridField){x*=1.14;y*=1.12;z=z<.9?z*.875:.7875+(z-.9)*1.035}return ({x:opts.anchorX+(x*Math.cos(r)+y*Math.sin(r))*opts.scale,y:opts.anchorY-((z*Math.cos(e))-(y*Math.cos(r)-x*Math.sin(r))*Math.sin(e))*opts.scale})};
 // Transfer only occupied pixels. Preserve the original world origin for every pose.
 let l=f.width,rgt=-1,top=f.height,bot=-1
 for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++)if(f.data[(y*f.width+x)*4+3]){
 l=Math.min(x,l);rgt=Math.max(x,rgt);top=Math.min(top,y);bot=Math.max(bot,y)
 }
 if(rgt<0||l===0||top===0||rgt===f.width-1||bot===f.height-1)throw Error('Frame bounds '+kind+' '+dir+' '+u)
 const width=rgt-l+1,height=bot-top+1,data=new Uint8ClampedArray(width*height*4)
 for(let j=0;j<height;j++){const offset=((top+j)*f.width+l)*4;data.set(f.data.subarray(offset,offset+width*4),j*width*4)}
 opts.anchorX-=l;opts.anchorY-=top
 return {width,height,data,meta:{ball:actual.ball?project(actual.ball.center):null,release:p.releasePoint?project(p.releasePoint):null,head:project(actual.head),hands:actual.arms.map(a=>project(a.hand)),hip:project(actual.hip),bar:bar?.ends.map(project),anchor:[opts.anchorX,opts.anchorY],scale:opts.scale}};
}
if(typeof self!=='undefined')self.onmessage=({data:d})=>{try{const f=renderCombine55(d);self.postMessage({key:d.key,j:d.j,width:f.width,height:f.height,data:f.data.buffer,meta:f.meta},[f.data.buffer])}catch(e){self.postMessage({key:d.key,error:String(e)})}};
