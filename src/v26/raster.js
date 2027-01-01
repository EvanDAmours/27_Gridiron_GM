// Standalone CPU pixel renderer. True orthographic 3D projection and a per-pixel
// depth buffer; no paint-over/recolor masks or external rendering dependency.
import {SOURCE_PALETTE} from './sourcePalette.js';
import {createArtShader} from './artShader.js';
import {V,add,sub,mul,dot,len,norm,cross,lerp,deg} from './rig.js';
export const material=(color,kind='cloth')=>({c:[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),kind});
export class Mesh {
 constructor(){this.tris=[]}
 tri(a,b,c,m){this.tris.push({a,b,c,m})}
 quad(a,b,c,d,m){this.tri(a,b,c,m);this.tri(a,c,d,m)}
}
const vertex=(p,n)=>({p,n:norm(n)});
// Tessellation by size on screen, for the plain shapes (not those with a per-facet selector or texture coordinates,
// whose stripes and panels are counted in facets): set to the render's pixels per unit, each facet spans about a
// pixel and a quarter, never more facets than the shape asked for. A gem a third of a pixel across needs six sides,
// not twenty. 0 (the default) keeps every facet: the large portraits draw at full detail.
const AO_DIRS=[1,0,-1,0,0,1,0,-1,1,1,-1,1,1,-1,-1,-1],AO_SOFT=[1,.95,.89,.82],AO_HARD=[1,.92,.84,.77],SEAM_ADD=[4,5,8],EDGE_ADD=[2,3,5],LENS_RGB=[190,211,230];
let pxPerUnit=0;export const setDetail=px=>{pxPerUnit=px||0};
const lod=(n,r,min,arc=2*Math.PI)=>pxPerUnit?Math.min(n,Math.max(min,Math.ceil(arc*r*pxPerUnit/1.25))):n;
export function ellipsoid(mesh,c,x,y,z,rx,ry,rz,mat,seg=20,rings=12,selector=null){
 if(!selector&&pxPerUnit){const r=Math.max(rx,ry,rz);seg=lod(seg,r,6);rings=lod(rings,r,4,Math.PI)}
 const ring=(j,i)=>{const t=Math.PI*j/rings,f=2*Math.PI*i/seg,s=Math.sin(t),q=[Math.cos(f)*s,Math.sin(f)*s,Math.cos(t)];return vertex(add(c,add(add(mul(x,q[0]*rx),mul(y,q[1]*ry)),mul(z,q[2]*rz))),add(add(mul(x,q[0]/rx),mul(y,q[1]/ry)),mul(z,q[2]/rz)))};
 const verts=Array.from({length:rings+1},(_,j)=>Array.from({length:seg+1},(_,i)=>ring(j,i)));
 for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){let a=verts[j][i],b=verts[j][i+1],d=verts[j+1][i],e=verts[j+1][i+1];let m=selector?selector(j,i,lerp(a.p,e.p,.5)):mat;if(m)mesh.quad(a,b,e,d,m)}
}
// Profile defined by [t, horizontal radius, depth radius, material-after-ring].
export function loft(mesh,a,b,profile,baseMat,{ref=[1,0,0],sides=20,selector=null,texcoords=null}={}){
 if(!selector&&!texcoords&&pxPerUnit){let r=0;for(const q of profile)r=Math.max(r,q[1],q[2]);sides=lod(sides,r,5)}
 const D=norm(sub(b,a));let X=norm(sub(ref,mul(D,dot(ref,D))));if(len(X)<.1)X=norm(cross([0,1,0],D));const Y=norm(cross(D,X));
 function rv(j,i){const [t,rx,ry]=profile[j],ang=i*2*Math.PI/sides,cs=Math.cos(ang),sn=Math.sin(ang),lo=profile[Math.max(0,j-1)],hi=profile[Math.min(profile.length-1,j+1)],dt=Math.max(.0001,(hi[0]-lo[0])*len(sub(b,a))),slope=((hi[1]-lo[1])*cs*cs+(hi[2]-lo[2])*sn*sn)/dt,N=add(add(mul(X,cs*(ry/rx)),mul(Y,sn*(rx/ry))),mul(D,-slope));const v=vertex(add(lerp(a,b,t),add(mul(X,rx*cs),mul(Y,ry*sn))),N);if(texcoords)v.uv=texcoords(j,i,rx,ry,cs,sn,t);return v}
 const verts=Array.from({length:profile.length},(_,j)=>Array.from({length:sides+1},(_,i)=>rv(j,i)));
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<sides;i++){let m=selector?selector(j,i,profile[j][3]||baseMat):profile[j][3]||baseMat;if(m)mesh.quad(verts[j][i],verts[j][i+1],verts[j+1][i+1],verts[j+1][i],m)}
 // End caps overlap adjoining joint meshes; close otherwise visible surfaces.
 for(let i=0;i<sides;i++){for(const [j,sign] of [[0,-1],[profile.length-1,1]]){const m=profile[j][3]||baseMat;mesh.tri(vertex(lerp(a,b,profile[j][0]),mul(D,sign)),verts[j][i],verts[j][i+1],m)}}
 return {X,Y,D};
}
export function tube(mesh,points,r,mat,sides=8){
 for(let i=1;i<points.length;i++)if(len(sub(points[i],points[i-1]))>.00001)loft(mesh,points[i-1],points[i],[[0,r,r],[1,r,r]],mat,{sides,ref:[1,0,0]});
}
export function patch(mesh,a,b,c,d,m){const n=norm(cross(sub(b,a),sub(d,a)));mesh.quad(vertex(a,n),vertex(b,n),vertex(c,n),vertex(d,n),m)}
export function renderMesh(mesh,{width=176,height=192,scale=84,yaw=63,elevation=13,anchorX=88,anchorY=174,outline=true,levels=7,retroStyle=false,hybridField=false}={}){
 if(hybridField){
  // Same V7 world-space compression, including every mesh in contact pairs.
  const seen=new Set(),leg=.875,upper=1.035,xs=1.14,ys=1.12,split=.90;
  const squash=v=>{if(seen.has(v))return;seen.add(v);
   const z=v.p[2];v.p=[v.p[0]*xs,v.p[1]*ys,z<split?z*leg:split*leg+(z-split)*upper];
   v.n=norm([v.n[0]/xs,v.n[1]/ys,v.n[2]/(z<split?leg:upper)]);
  };
  for(const t of mesh.tris){squash(t.a);squash(t.b);squash(t.c)}
  const hi=renderMesh(mesh,{width:width*2,height:height*2,scale:scale*2,yaw,elevation,anchorX:anchorX*2,anchorY:anchorY*2,outline,levels,retroStyle:"refined"});
  // V7's area-resolved field LOD: binary alpha, clean silhouettes and
  // small typography details. The engine's original anchor never moves.
  const data=new Uint8ClampedArray(width*height*4),src=hi.data,stride=width*8,ids=new Int32Array(4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const k=(y*2*width*2+x*2)*4;ids[0]=k;ids[1]=k+4;ids[2]=k+stride;ids[3]=k+stride+4;let n=0,rs=0,gs=0,bs=0,dn=0,dr=0,dg=0,db=0;
   for(const i of ids)if(src[i+3]>=128){n++;const r=src[i],g=src[i+1],b=src[i+2];rs+=r;gs+=g;bs+=b;if(r*.21+g*.72+b*.07<24){dn++;dr+=r;dg+=g;db+=b}}
   if(n<2)continue;if(dn>=Math.ceil(n*.65)){n=dn;rs=dr;gs=dg;bs=db}const j=(y*width+x)*4;data[j]=Math.min(255,Math.round(rs/n/4)*4);data[j+1]=Math.min(255,Math.round(gs/n/4)*4);data[j+2]=Math.min(255,Math.round(bs/n/4)*4);data[j+3]=255;
  }
  return {width,height,anchorX,anchorY,data,numberPixels:hi.numberPixels,visorPixels:hi.visorPixels,triangles:hi.triangles};
 }
 const R=[Math.cos(deg(yaw)),Math.sin(deg(yaw)),0],D=[-Math.sin(deg(yaw))*Math.cos(deg(elevation)),Math.cos(deg(yaw))*Math.cos(deg(elevation)),Math.sin(deg(elevation))],U=norm(cross(D,R)); // D × R points down; explicitly negate
 const UP=mul(U,-1);
 const key=norm([-.44,.47,.78]),light=norm(add(mul(key,.48),add(add(mul(D,.38),mul(UP,.79)),mul(R,-.36)))),half=norm(add(light,D));
 const depth=new Float32Array(width*height);depth.fill(-1e6);const colors=new Uint8ClampedArray(width*height*4),owner=new Uint16Array(width*height);
 const transformed=new Map(),transform=v=>{let p=transformed.get(v);if(!p){const uv=v.uv;p=[anchorX+dot(v.p,R)*scale,anchorY-dot(v.p,UP)*scale,dot(v.p,D),dot(v.n,light),dot(v.n,half),uv?uv[0]:0,uv?uv[1]:0,uv?uv[2]:0,dot(v.n,D)];transformed.set(v,p)}return p};
 // Material-specific, palette-quantized lighting. Preserve hard pixel
 // clusters: matte textile, glossy polycarbonate, painted steel, leather,
 // rubber and skin have their own light responses. No random pixel noise.
 const shaderCache=new WeakMap(),softKinds=new Set(['skin','face','jersey','pad','pants','sock','shell','shell-stripe','helmet-padding','cloth']);
 // Smooth diffuse at the geometry level, then quantize to explicit console-art
 // steps. Denser intermediate tones on muscle/cloth suppress the polygonal
 // contours without introducing antialiasing or screen-space blur.
 const softness=(kind)=>kind==='shell'||kind==='shell-stripe'? .84:kind==='skin'||kind==='face'?.74:1;
 const softTone=[.69,.73,.78,.83,.88,.93,.98,1.035,1.075];
 const shellTone=[.43,.51,.60,.69,.78,.87,.96,1.06,1.14];
 const clamp8=v=>Math.max(0,Math.min(255,Math.round(v/2)*2));
 function palette(m){
  let table=shaderCache.get(m);if(table)return table;
  const mx=Math.max(...m.c),mn=Math.min(...m.c),white=mx>165&&mx-mn<35;
  const kind=m.kind,metal=kind==='metal'||kind==='facemask',shell=kind==='shell'||kind==='shell-stripe';
  const base=kind==='skin'||kind==='face'?[.53,.68,.83,1,1.13]:
    shell?[.41,.62,.82,1.02,1.14]:
    metal?[.47,.64,.84,1.00,1.10]:
    kind==='leather'?[.41,.60,.80,.96,1.09]:
    kind==='rubber'?[.50,.67,.82,.97,1.07]:
    kind==='number'||kind==='badge'||kind==='lace'?[.68,.78,.89,.99,1.04]:
    kind==='glove'||kind==='shoe'||kind==='shoe-trim'?[.57,.73,.87,.99,1.05]:
    white?[.65,.78,.88,.97,1.02]:[.52,.69,.85,1.0,1.09];
  // Cool contact shadows and restrained neutral light on textiles.
  const shadow=kind==='skin'||kind==='face'?[4,1,-2]:[-2,0,5];
  const soft=softKinds.has(kind);
  table=Array.from({length:soft?9:5},(_,band)=>Array.from({length:4},(_,spec)=>{
   let k=soft?(shell?shellTone[band]:softTone[band]-(white?.024:0)):base[band],gloss=0,add=0;
   if(shell)gloss=[0,3,10,24][spec];
   else if(metal){gloss=[0,4,13,26][spec];add=kind==='facemask'?3:0;}
   else if(kind==='leather')gloss=[0,0,3,8][spec];
   else if(kind==='jersey'||kind==='pad')gloss=[0,0,2,5][spec];
   else if(kind==='shoe'||kind==='shoe-trim'||kind==='glove')gloss=[0,0,2,6][spec];
   else if(kind==='diamond'){k=1.05;gloss=34+spec*10}
   else if(kind==='face')add=band>=2?3:0;
   // Lift saturated helmet highlights in blue, not towards pale grey.
   const specTint=shell&&mx-mn>50?[.52,.78,1.0]:[.95,1,1.04];
   return m.c.map((v,i)=>clamp8(v*k+gloss*specTint[i]+add+shadow[i]*(1-band/(soft?12:6))));
  }));shaderCache.set(m,table);return table;
 }
 // Sample the reference artwork's controlled palette without recoloring
 // skin, ball, custom gear or the background. The highlight key is fixed
 // to the view so all eight directions retain the same 16-bit treatment.
 const retroKinds=new Set(['jersey','jersey-seam','pad','pants','sock','shell','shell-stripe','stripe','number','glove','shoe','shoe-trim','white','helmet-padding','facemask']);
 const blueRamp=[SOURCE_PALETTE.blue[0],SOURCE_PALETTE.blue[1],SOURCE_PALETTE.blue[2],SOURCE_PALETTE.blue[3],[26,84,183],[66,111,192]];
 const whiteRamp=[[152,154,162],[204,206,210],[235,236,237],[247,247,245],[253,253,252],[255,255,255]];
 const redRamp=[[94,13,26],[145,16,33],[183,22,43],[204,32,43],[229,46,54],[245,76,77]];
 const retroShade=(m,d,h)=>{
  if(!retroStyle)return null;
  const [r,g,b]=m.c,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  const j=d<-.15?0:d<.04?1:d<.26?2:d<.50?3:d<.77?4:5;
  if(m.kind==='skin'||m.kind==='face'){
   const k=[.55,.73,.88,1,1.07,1.14][j];return m.c.map((v,i)=>clamp8(v*k+(j>3?([4,2,0][i]):0)));
  }
  if(!retroKinds.has(m.kind))return null;
  let ramp=null;
  if(b>r+28&&b>g+15&&b>85)ramp=blueRamp;
  else if(r>g+45&&r>b+36&&r>110)ramp=redRamp;
  else if(hi-lo<38&&lo>165)ramp=whiteRamp;
  if(!ramp)return null;
  const index=m.kind==='number'?Math.max(3,j):m.kind==='shell'&&h>.96?Math.min(5,j+1):j;
  const color=ramp[index],dim=m.kind==='jersey-seam'?.82:1;
  return color.map(v=>Math.round(v*dim));
 };
 const refinedShade=createArtShader();
 const shade=(m,d,h,view)=>{if(retroStyle==='refined')return refinedShade(m,d,h,view);const ref=retroShade(m,d,h);if(ref)return ref;const soft=softKinds.has(m.kind),band=soft?Math.max(0,Math.min(8,Math.round((d+.60)*5))):d<-.11?0:d<.13?1:d<.40?2:d<.71?3:4,spec=h>.958?3:h>.86?2:h>.68?1:0;return palette(m)[band][spec]};
 const matInfo=[null];let materialIds=new Map(),mid=0;
 const transparent=[];
 for(const {a,b,c,m} of mesh.tris){if(m.alpha!==undefined){transparent.push({a,b,c,m});continue}let A=transform(a),B=transform(b),C=transform(c),den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(den)<1e-5)continue;
  if(!materialIds.has(m)){materialIds.set(m,++mid);matInfo[mid]=m;}const id=materialIds.get(m);
  let x0=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])-.5)),x1=Math.min(width-1,Math.floor(Math.max(A[0],B[0],C[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])-.5)),y1=Math.min(height-1,Math.floor(Math.max(A[1],B[1],C[1])-.5));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((B[1]-C[1])*(x+.5-C[0])+(C[0]-B[0])*(y+.5-C[1]))/den,v=((C[1]-A[1])*(x+.5-C[0])+(A[0]-C[0])*(y+.5-C[1]))/den,w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;const z=A[2]*u+B[2]*v+C[2]*w,k=y*width+x;if(z<depth[k])continue;depth[k]=z;let fragment=m,fragmentId=id;if(m.tex&&a.uv&&b.uv&&c.uv){fragment=m.tex(A[5]*u+B[5]*v+C[5]*w,A[6]*u+B[6]*v+C[6]*w,A[7]*u+B[7]*v+C[7]*w,scale)||m;if(!materialIds.has(fragment)){materialIds.set(fragment,++mid);matInfo[mid]=fragment;}fragmentId=materialIds.get(fragment)}owner[k]=fragmentId;const rgb=shade(fragment,A[3]*u+B[3]*v+C[3]*w,A[4]*u+B[4]*v+C[4]*w,A[8]*u+B[8]*v+C[8]*w),i=k*4;colors[i]=rgb[0];colors[i+1]=rgb[1];colors[i+2]=rgb[2];colors[i+3]=255}
 }
 // Depth-derived local ambient occlusion. Compare nearby visible surfaces
 // against the local depth slope so a tilted flat jersey is not darkened.
 // Quantized at native resolution; no blurred pixels, no cross-colour bleed.
 const aoSource=new Uint8ClampedArray(colors),aoProtected=new Set(['number','diamond','lace','badge','stripe','shell-stripe','leather']);
 const radius=scale>=70?3:2;
 for(let y=radius;y<height-radius;y++)for(let x=radius;x<width-radius;x++){
  const k=y*width+x,i=k*4,m=matInfo[owner[k]];
  if(!aoSource[i+3]||!m||aoProtected.has(m.kind))continue;
  let blocked=0,valid=0;
  for(let s=0;s<16;s+=2){
   const dx=AO_DIRS[s],dy=AO_DIRS[s+1],a=k+dx+dy*width,b=k+dx*radius+dy*radius*width;
   if(!aoSource[b*4+3])continue;valid++;
   const local=aoSource[a*4+3]&&owner[a]===owner[k]?Math.max(-.04,Math.min(.04,depth[a]-depth[k])):0;
   const diff=depth[b]-depth[k]-local*radius;
   if(diff>.028&&diff<.22)blocked+=Math.min(1,(diff-.028)/.085);
  }
  if(valid&&blocked>=1.15){const level=blocked>=4?3:blocked>=2.3?2:1,factor=(softKinds.has(m.kind)?AO_SOFT:AO_HARD)[level];for(let q=0;q<3;q++)colors[i+q]=Math.round(aoSource[i+q]*factor)}
 }
 // Sprite artist finishing pass: broad clean clusters, sharp contour,
 // and contact ink at real material/occlusion boundaries. Preserve numbers,
 // jewellery, laces and face/helmet details rather than smearing them.
 if(outline){
  const detailKinds=new Set(['metal','facemask','face','diamond','number','lace','leather','shell','shell-stripe','stripe','jersey-seam','badge','rubber','shoe-trim']);
  const original=new Uint8ClampedArray(colors),around=new Int32Array(8),ring=new Int32Array(8),nei=new Int32Array(4);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const k=y*width+x,i=k*4;if(!original[i+3])continue;
   const mat=matInfo[owner[k]];if(!mat||detailKinds.has(mat.kind))continue;
   around[0]=k-1;around[1]=k+1;around[2]=k-width;around[3]=k+width;around[4]=k-width-1;around[5]=k-width+1;around[6]=k+width-1;around[7]=k+width+1;
   let split=false;for(let s=0;s<8;s++){const j=around[s];if(owner[j]!==owner[k]||!original[j*4+3]){split=true;break}}
   if(split)continue;
   const here=(original[i]<<16)|(original[i+1]<<8)|original[i+2];let same=0;
   for(let s=0;s<8;s++){const b=around[s]*4,v=(original[b]<<16)|(original[b+1]<<8)|original[b+2];ring[s]=v;if(v===here)same++}
   if(same>1)continue;
   /* (a colour held by 6 of the 8 neighbours is among the first three) */
   for(let s=0;s<3;s++){const col=ring[s];let n=0;for(let q=0;q<8;q++)if(ring[q]===col)n++;if(n>=6){colors[i]=col>>16;colors[i+1]=col>>8&255;colors[i+2]=col&255;break}}
  }
  const clean=new Uint8ClampedArray(colors);
  const boundaryKinds=new Set(['skin','jersey','jersey-seam','pad','pants','sock','shoe','glove','white','rubber']);
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const k=y*width+x,i=k*4;
   if(!clean[i+3]){
    if(clean[i-1]||clean[i+7]||clean[i-width*4+3]||clean[i+width*4+3]){colors[i]=8;colors[i+1]=12;colors[i+2]=18;colors[i+3]=255}
   }else{
    const m=matInfo[owner[k]],kind=m?.kind,bound=boundaryKinds.has(kind),dk=depth[k],ok=owner[k];
    nei[0]=k-1;nei[1]=k+1;nei[2]=k-width;nei[3]=k+width;
    let edge=false,contact=false,seam=false,continuous=false;
    for(let s=0;s<4;s++){
     const j=nei[s],oj=owner[j];
     if(oj===ok&&Math.abs(depth[j]-dk)<.045)continuous=true;
     if(!clean[j*4+3]){edge=true;continue}
     if(depth[j]>dk+(oj!==ok?.033:.076))contact=true;
     if(bound&&!seam&&depth[j]>dk+.009){const kj=matInfo[oj]?.kind;if(boundaryKinds.has(kj)&&kj!==kind&&Math.abs(depth[j]-dk)<.10)seam=true}
    }
    if((contact||seam)&&m?.kind!=='number'&&m?.kind!=='diamond'&&m?.kind!=='lace'&&m?.kind!=='leather'){
     const soft=softKinds.has(m?.kind);const factor=contact?(soft&&continuous?.84:.68):soft?.90:.83;for(let q=0;q<3;q++)colors[i+q]=Math.round(clean[i+q]*factor+SEAM_ADD[q]);
    }else if(edge&&Math.max(clean[i],clean[i+1],clean[i+2])>65&&m?.kind!=='diamond'){
     for(let q=0;q<3;q++)colors[i+q]=Math.round(clean[i+q]*(width>=140?.69:.83)+EDGE_ADD[q]);
    }
   }
  }
 }
 // Transparent visor depth-test against the fully rendered opaque cage/face.
 // Nearest lens fragment only; crossing triangle edges cannot double-darken it.
 const lensZ=new Float32Array(width*height);lensZ.fill(-1e6);let visorPixels=0;
 if(transparent.length){const lens=new Uint8ClampedArray(width*height*4),q=(x)=>Math.max(0,Math.min(1,x)),step=(x,n=12)=>Math.round(q(x)*n)/n;
  for(const {a,b,c,m} of transparent){
   const A=transform(a),B=transform(b),C=transform(c),den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(den)<1e-5)continue;
   const x0=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])-.5)),x1=Math.min(width-1,Math.floor(Math.max(A[0],B[0],C[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])-.5)),y1=Math.min(height-1,Math.floor(Math.max(A[1],B[1],C[1])-.5));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((B[1]-C[1])*(x+.5-C[0])+(C[0]-B[0])*(y+.5-C[1]))/den,v=((C[1]-A[1])*(x+.5-C[0])+(A[0]-C[0])*(y+.5-C[1]))/den,w=1-u-v;if(Math.min(u,v,w)<-.00001)continue;
    const z=A[2]*u+B[2]*v+C[2]*w,k=y*width+x;if(z<depth[k]+.0003||z<lensZ[k]||matInfo[owner[k]]?.kind==='facemask')continue;
    lensZ[k]=z;const i=k*4,h=A[4]*u+B[4]*v+C[4]*w,t=A[6]*u+B[6]*v+C[6]*w,uu=A[5]*u+B[5]*v+C[5]*w,facing=Math.abs(A[8]*u+B[8]*v+C[8]*w);
    // Broad reflection of overhead daylight fading towards the lower cheek
    // edge. Fresnel is strongest at the curved temples, while the clear
    // centre stays genuinely transparent. Quantized, never random pixels.
    const fresnel=Math.pow(1-q(facing),2.1),sky=step(.16+.41*t+.22*fresnel+.10*Math.max(0,h));
    const highlight=step(q((h-.83)/.17)*q((t-.49)/.51)*.36),edge=step(Math.max(q((t-.93)/.07),q((.045-t)/.045),q((Math.abs(uu)-.96)/.04))*.15);
    const reflection=Math.min(.80,(sky+highlight+edge)*(m.reflect||.30)),reflectionRGB=LENS_RGB;
    for(let j=0;j<3;j++)lens[i+j]=clamp8(m.c[j]*(1-reflection)+reflectionRGB[j]*reflection);
    lens[i+3]=Math.round(255*Math.min(.98,m.alpha+fresnel*(1-m.alpha)*.29+highlight*(1-m.alpha)*.65+edge*.19));
   }
  }
  for(let k=0;k<lensZ.length;k++){const i=k*4,a=lens[i+3]/255;if(!a)continue;visorPixels++;const b=colors[i+3]/255,oa=a+b*(1-a);for(let j=0;j<3;j++)colors[i+j]=Math.round((lens[i+j]*a+colors[i+j]*b*(1-a))/oa);colors[i+3]=Math.round(oa*255)}
 }
 /* (the tag test once per material, not once per pixel) */
 const torsoOf=new Uint8Array(matInfo.length),numberOf=new Uint8Array(matInfo.length);
 for(let id=1;id<matInfo.length;id++){const tag=matInfo[id]?.tag;torsoOf[id]=tag?.startsWith('torso')?1:0;numberOf[id]=tag?.startsWith('torso-number')?1:0}
 const torsoMask=new Uint8Array(owner.length),numberMask=new Uint8Array(owner.length);let numberPixels=0;
 for(let k=0;k<owner.length;k++){const id=owner[k];if(!id)continue;torsoMask[k]=torsoOf[id];if(numberOf[id]){numberMask[k]=1;numberPixels++}}
 return {width,height,anchorX,anchorY,data:colors,depth,torsoMask,numberMask,numberPixels,visorPixels,triangles:mesh.tris.length};
}
