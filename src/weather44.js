// Visual weather only. Sampling is deterministic and never consumes gameplay RNG.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const presets={lightSnow:{snow:1},heavySnow:{snow:2},lightRain:{rain:1},heavyRain:{rain:2}};
export const weatherState=wx=>typeof wx==='string'?(presets[wx]||{}):(wx||{});
export function weatherKind(wx){const w=weatherState(wx);return w.snow?(w.snow>=2?'heavySnow':'lightSnow'):w.rain?(w.rain>=2?'heavyRain':'lightRain'):null}
const H=(x,y=0)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);return mix(mix(H(a,b),H(a+1,b),s),mix(H(a,b+1),H(a+1,b+1),s),t)}
const textures=new Map(),stats={builds:0,particles:0};
const factory=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export const surfaceBounds={x:-17,y:-34,width:134,height:68};
export function buildWeatherPixels(kind,start=0,end=640,data=new Uint8ClampedArray(1536*640*4)){
 const snow=kind.includes('Snow'),heavy=kind.startsWith('heavy'),d=data;
 for(let py=start;py<end;py++)for(let px=0;px<1536;px++){
  const x=-17+px*134/1536,y=-34+py*68/640;
  const broad=noise(x*.26,y*.27),fine=noise(x*1.7+y*.4,y*2.3),grain=H(px,py),index=(py*1536+px)*4;
  let alpha,r,b,green;
  if(snow){
   const drift=.52*broad+.29*fine+.19*noise(x*.72-y*.4,y*.57);
   const speck=grain>.83?1:0;
   let cover=heavy?clamp((drift-.22)*2.7,.23,.96):clamp((drift-.54)*4.8,0,.65)*(.62+.38*speck);
   // Scoured lines and worn patches leave the markings legible under the drifts.
   const line=Math.abs(x/5-Math.round(x/5))*5;
   if(x>0&&x<100&&line<.13)cover*=heavy?.53:.7;
   if(Math.abs(y)<8&&fine<.38)cover*=heavy?.62:.4;
   const tone=Math.floor((grain*.45+fine*.55)*4)*3;
   r=220+tone;green=229+tone;b=233+tone;alpha=cover*(heavy?.96:.87);
  }else{
   // Smooth irregular pools are fixed in field coordinates, with pale reflected sky.
   const pool=clamp((.62*broad+.38*fine-(heavy?.45:.56))*7);
   const streak=noise(x*.35+y*.12,y*2.7);
   r=Math.round(mix(9,103,pool));green=Math.round(mix(28,131,pool));b=Math.round(mix(27,143,pool));
   alpha=(heavy?.22:.10)+pool*(heavy?.28:.15);
   if(pool>.4&&streak>.64){r+=16;green+=17;b+=17;alpha+=.04}
  }
  d[index]=r;d[index+1]=green;d[index+2]=b;d[index+3]=Math.round(alpha*255);
 }
 return data;
}
function install(kind,data,make){
 const c=make(1536,640),g=c.getContext('2d'),im=g.createImageData(1536,640);im.data.set(data);g.putImageData(im,0,0);
 textures.set(kind,c);stats.builds++;if(textures.size>2)textures.delete(textures.keys().next().value);return c;
}
const pending=new Map();
export function prepareWeather(wx,make=factory){
 const kind=weatherKind(wx);if(!kind)return Promise.resolve(null);
 if(textures.has(kind))return Promise.resolve(textures.get(kind));if(pending.has(kind))return pending.get(kind);
 const work=new Promise(resolve=>{
  let worker,settled=false,falling=false;
  const finish=data=>{if(settled)return;settled=true;worker?.terminate();resolve(install(kind,data,make))};
  const fallback=async()=>{
   if(falling||settled)return;falling=true;worker?.terminate();const data=new Uint8ClampedArray(1536*640*4);
   for(let row=0;row<640;row+=12){buildWeatherPixels(kind,row,Math.min(640,row+12),data);await new Promise(r=>setTimeout(r,0))}
   finish(data);
  };
  try{
   if(typeof Worker==='undefined'){fallback();return}
   worker=new Worker(new URL('./weather44-worker.js',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{if(data?.buffer?.byteLength===1536*640*4)finish(new Uint8ClampedArray(data.buffer));else fallback()};
   worker.onerror=fallback;worker.postMessage({kind});
  }catch{fallback()}
 });
 pending.set(kind,work);work.finally(()=>pending.delete(kind));return work;
}
export function weatherTexture(wx,make){
 const kind=weatherKind(wx);if(!kind)return null;if(textures.has(kind))return textures.get(kind);
 // Explicit factories allow offline art export. Runtime construction is asynchronous.
 if(make)return install(kind,buildWeatherPixels(kind),make);
 prepareWeather(wx);return null;
}
export function drawWeatherSurface(ctx,cam,wx){
 const c=weatherTexture(wx);if(!c)return;
 const a=cam.toScreen(-17,-34),b=cam.toScreen(117,34);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.translate(a[0],a[1]);ctx.scale(Math.sign(b[0]-a[0])||1,1);
 ctx.drawImage(c,0,0,Math.abs(b[0]-a[0]),b[1]-a[1]);ctx.restore();
}
// The entrance camera projects the same world texture onto the turf plane.
export function drawEntranceWeather(ctx,cam,W,H,wx){
 const c=weatherTexture(wx);if(!c)return;
 const p=cam.local(-34,-7),u=cam.local(-34,127),v=cam.local(34,-7);
 const ux=(u[0]-p[0])/c.width,uz=(u[1]-p[1])/c.width,vx=(v[0]-p[0])/c.height,vz=(v[1]-p[1])/c.height;
 for(let y=Math.max(0,cam.horizon+3);y<H;y+=Math.max(4,H/100)){
  const h=Math.max(4,H/100),z=cam.eyeHeight*cam.focal/(y+h*.5-cam.horizon),sx=cam.focal/z,sy=-cam.eyeHeight*cam.focal/(z*z);
  ctx.save();ctx.beginPath();ctx.rect(0,y,W,h+.3);ctx.clip();
  ctx.transform(ux*sx,uz*sy,vx*sx,vz*sy,W*.5+p[0]*sx,y+h*.5+(p[1]-z)*sy);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(c,0,0);ctx.restore();
 }
}
const mod=(x,m)=>((x%m)+m)%m;
export function drawWeatherSplashes(ctx,cam,{wx,time=0}={}){
 const w=weatherState(wx);if(!w.rain||!cam.toScreen)return;
 const n=w.rain>=2?75:24,s=cam.s,sq=cam.sq??.42;
 ctx.save();ctx.lineWidth=Math.max(.7,s*.045);ctx.strokeStyle='#b6d2d3';ctx.beginPath();
 for(let i=0;i<n;i++){
  const x=H(i,11)*120-10,y=H(i,12)*51-25.5,p=mod(time*(1.7+H(i,13))+H(i,14),1);
  if(p>.32)continue;
  const [a,b]=cam.toScreen(x,y);if(a<0||a>cam.W||b<0||b>cam.H)continue;
  const r=s*(.045+.13*p/.32);ctx.moveTo(a+r,b);ctx.ellipse(a,b,r,r*sq,0,0,Math.PI*2);
 }
 ctx.globalAlpha*=w.rain>=2?.48:.3;ctx.stroke();ctx.restore();
}
export function drawPrecipitation(ctx,cam,{wx,time=0,wind,reducedMotion=false}={}){
 const w=weatherState(wx),kind=weatherKind(w);if(!kind){stats.particles=0;return}
 const snow=!!w.snow,heavy=(w.snow||w.rain)>=2,W=cam.W,Hh=cam.H;
 if(!W||!Hh)return;
 const t=reducedMotion?0:Math.max(0,time),area=clamp(W*Hh/190000,.6,1.6);
 const n=Math.round((snow?(heavy?340:85):(heavy?270:95))*area),fx=cam.fx||1;
 stats.particles=n;
 const gust=heavy?.55+.45*Math.sin(t*.63+Math.sin(t*.19)):0;
 const wxd=clamp((wind?.x||0)*fx,-12,12)*5,wyd=clamp(wind?.y||0,-12,12)*1.8;
 ctx.save();const opacity=ctx.globalAlpha;ctx.beginPath();ctx.rect(0,0,W,Hh);ctx.clip();
 // Atmospheric veils sit behind the precipitation, never over the HUD.
 ctx.fillStyle=snow?`rgba(218,229,238,${heavy?.075+.035*gust:.015})`:`rgba(13,26,39,${heavy?.11:.045})`;ctx.fillRect(0,0,W,Hh);
 if(snow){
  for(let layer=0;layer<3;layer++){
   ctx.fillStyle=layer===0?'#c7dbe4':layer===1?'#f1f3ee':'#ffffff';
   for(let i=layer;i<n;i+=3){
    const near=layer/2,fall=24+near*66+H(i,2)*(heavy?42:23);
    const drift=wxd*(.35+near*.4)+(heavy?-75-65*gust:7)+wyd;
    const x=mod(H(i,4)*(W+150)+t*drift+Math.sin(t*(.6+H(i,3))+i)*(heavy?8:14),W+150)-75;
    const y=mod(H(i,5)*(Hh+30)+t*fall,Hh+30)-15;
    const size=layer===2?(H(i,6)>.90?3:2):1;
    ctx.globalAlpha=opacity*(layer===0?.35:layer===1?.72:.83);
    ctx.fillRect(Math.round(x),Math.round(y),size,size);
    if(heavy&&layer===2&&gust>.6){ctx.globalAlpha=opacity*.22;ctx.fillRect(Math.round(x+3),Math.round(y-1),3,1)}
   }
  }
  if(heavy){
   // Thin, wind-blown spindrift sweeps across the low field.
   const band=ctx.createLinearGradient(0,Hh*.45,0,Hh);band.addColorStop(0,'#e9f2f000');band.addColorStop(.72,`rgba(229,240,241,${.025+.025*gust})`);band.addColorStop(1,'#e9f2f000');ctx.globalAlpha=opacity;ctx.fillStyle=band;ctx.fillRect(0,Hh*.45,W,Hh*.55);
  }
 }else{
  for(let layer=0;layer<3;layer++){
   const fall=430+layer*190,drift=40+wxd+(heavy?38*gust:0)+wyd;
   ctx.strokeStyle=layer===0?'#a0bac6':'#d1e1e3';ctx.globalAlpha=opacity*[.19,.35,.49][layer];ctx.lineWidth=layer===2&&heavy?1.25:.8;ctx.beginPath();
   for(let i=layer;i<n;i+=3){
    const speed=fall+H(i,2)*170,x=mod(H(i,4)*(W+160)+t*drift,W+160)-80,y=mod(H(i,5)*(Hh+40)+t*speed,Hh+40)-20;
    const length=(5+layer*4+H(i,6)*5)*(heavy?1.2:1),dx=drift/speed*length;
    ctx.moveTo(x,y);ctx.lineTo(x+dx,y+length);
   }
   ctx.stroke();
  }
 }
 ctx.restore();
}
export function weatherMetrics(){let bytes=0;for(const c of textures.values())bytes+=c.width*c.height*4;return{weatherTextureBuilds:stats.builds,weatherCachedMiB:bytes/1048576,weatherParticles:stats.particles,weatherPending:pending.size}}
