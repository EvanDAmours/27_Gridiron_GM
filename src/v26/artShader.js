// V7 material shader. All marks remain attached to material/UV coordinates.
// No screen-space painted equipment or pose-specific tricks. Quantized ramps
// are separate for cloth, plastic, ink, metal and human skin.
const clamp=(x,min=0,max=255)=>Math.max(min,Math.min(max,x));
const q=x=>Math.round(clamp(x)/2)*2;
const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const mul=(c,k)=>c.map(v=>v*k);
const pick=(a,t)=>a[Math.min(a.length-1,Math.max(0,Math.round(t*(a.length-1))))];
const blueCloth=[[8,19,48],[12,30,70],[15,44,103],[15,54,130],[19,65,151],[28,77,169],[41,90,182],[57,103,195]];
const blueShell=[[7,16,43],[10,26,66],[10,40,100],[13,54,135],[17,68,158],[27,83,180],[45,102,199],[78,133,216]];
const reds=[[80,13,26],[110,13,30],[147,17,37],[175,20,43],[195,26,49],[211,34,57],[231,51,70],[244,80,89]];
const whites=[[143,148,162],[173,177,187],[199,202,210],[220,223,229],[236,239,240],[246,247,245],[253,253,250],[255,255,255]];
const padWhites=[[128,135,148],[167,172,183],[196,201,210],[222,225,230],[239,241,243],[250,250,248],[255,255,253],[255,255,255]];
const cloth=new Set(['jersey','jersey-seam','pad','pants','sock','cloth','white','stripe','number','glove','shoe','shoe-trim','helmet-padding','shell','shell-stripe','badge','lace']);
export function createArtShader(){
 const cache=new WeakMap();
 function profile(m){
  let p=cache.get(m);if(p)return p;
  const [r,g,b]=m.c,hi=Math.max(r,g,b),lo=Math.min(r,g,b),kind=m.kind,
    isShell=kind==='shell'||kind==='shell-stripe',isSkin=kind==='skin'||kind==='face',
    isMetal=kind==='facemask'||kind==='metal',isLeather=kind==='leather',isInk=kind==='number',
    isBlue=b>r+28&&b>g+15&&b>=63&&r<b*.29&&g<b*.51&&g>b*.25&&b>100,isRed=r>g+36&&r>b+29&&r>75&&g<=b+8&&b<r*.36,
    isWhite=hi-lo<40&&lo>=156;
  let base=null,albedo=1;
  // Cloth panels and painted shell grooves differ by actual albedo, not
  // merely hue. V6 collapsed nearly every blue/white material to one ramp.
  if(cloth.has(kind)&&isBlue){
   base=isShell?blueShell:blueCloth;
   albedo=clamp(lum(m.c)/lum([16,63,149]),.46,1.24);
  }else if(cloth.has(kind)&&isRed){
   base=reds;albedo=clamp(lum(m.c)/lum([184,21,48]),.51,1.27);
  }else if(cloth.has(kind)&&isWhite){
   base=kind==='pad'?padWhites:whites;
   albedo=clamp((lum(m.c)/247)**1.15,.70,1.06);
  }
  const table=[];
  for(let band=0;band<9;band++){
   const t=band/8;
   for(let spec=0;spec<5;spec++){
    const sp=spec/4;let rgb;
    if(isSkin){
     // Warm diffuse, cool shadow, subtle reflected light; preserves every
     // supplied complexion. No harsh saturation shift at the elbows.
     const k=pick([.54,.63,.72,.81,.90,.99,1.065,1.12,1.17],t);
     rgb=m.c.map((v,i)=>v*k+(i===0?3*t:i===2?4*(1-t):1));
    }else if(kind==='diamond'){
     rgb=m.c.map(v=>v*(.62+.42*t)+sp*48);
    }else if(isMetal){
     const k=pick([.33,.43,.55,.66,.78,.91,1.04,1.17,1.31],t);
     rgb=m.c.map((v,i)=>v*k+sp*35+(i===2?6:0));
    }else if(isLeather){
     const k=pick([.48,.58,.69,.79,.9,1,1.08,1.16,1.2],t);
     rgb=m.c.map((v,i)=>v*k+sp*(i===0?10:5));
    }else if(base){
     // Printed digits retain brightness in diffuse shadow, but still curve
     // with the jersey; specular is only meaningful on glossy helmet shell.
     const u=isInk?Math.max(.55,t):t;
     rgb=mul(pick(base,u),albedo);
     if(isShell&&sp>0)rgb=rgb.map((v,i)=>v+sp*[13,20,27][i]);
     else if(kind==='glove'||kind==='shoe')rgb=rgb.map(v=>v+sp*6);
    }else{
     const k=pick([.47,.58,.69,.78,.87,.97,1.05,1.12,1.16],isInk?Math.max(t,.55):t);
     rgb=m.c.map(v=>v*k+(isShell?sp*18:0));
    }
    if(isShell) rgb=rgb.map((v,i)=>Math.min(252,v*.955+[0,3,7,12,16][spec]*(i===2?1.18:1)));
    if(kind==='visor')rgb=rgb.map((v,i)=>v*.88+(sp>=2?[29,39,46][i]:4));
    if(kind==='diamond'||isMetal)rgb=rgb.map(v=>v*(sp>=2?1.12:.94)+(sp>=2?13:0));
    if(kind==='glove')rgb=rgb.map(v=>v*(t>.53?1.04:.89));
    table.push(rgb.map(q));
   }
  }
  p={table,isShell,isSkin,isMetal,isInk,isLeather,kind};cache.set(m,p);return p;
 }
 return (m,d,h,view)=>{
  const p=profile(m);
  // A slightly wrapped diffuse key avoids almost black side walls. The
  // surface normal is interpolated in mesh space before quantization.
  const wrap=p.isSkin?.16:p.isShell?.06:.11;
  const nd=clamp((d+wrap)/(1+wrap),-1,1);
  const lit=clamp(.27+.73*nd,0,1);
  const band=Math.round(lit*8);
  const spec=p.kind==="visor"?(h>.86?3:0):p.isShell?h>.975?4:h>.92?3:h>.84?2:h>.76?1:0:p.isMetal?h>.95?4:h>.84?3:h>.72?2:h>.60?1:0:(p.isLeather||p.kind==='diamond'||p.kind==='shoe'||p.kind==='glove')&&h>.91?2:0;
  return p.table[band*5+spec];
 };
}
