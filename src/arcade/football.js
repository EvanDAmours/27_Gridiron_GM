// Orthographic surface rendering of a spinning leather football.
// First axis points downfield. The other two rotate around the long axis.
const bank=new Map(),tau=2*Math.PI;
export function surface(angle,roll){
 const data=new Uint8ClampedArray(48*48*4),co=Math.cos(angle),si=Math.sin(angle);
 for(let j=0;j<48;j++)for(let i=0;i<48;i++){
  const x=i-23.5,y=j-23.5,u=(co*x+si*y)/22,v=(co*y-si*x)/12;
  const rr=(1-u*u)*(1-.55*u*u),z2=rr-v*v;
  if(z2<0)continue;
  const z=Math.sqrt(z2),longitude=Math.atan2(v,z)-roll;
  const a=(1.55*u-1.1*u**3)*12/22,n=Math.hypot(a,v,z);
  const nx=(co*a-si*v)/n,ny=(si*a+co*v)/n,nz=z/n;
  const diffuse=Math.max(0,-.36*nx-.72*ny+.59*nz);
  const spec=Math.pow(Math.max(0,-.19*nx-.41*ny+.89*nz),16);
  const seam=Math.abs(Math.sin(2*longitude))<.11;
  const lace=Math.cos(longitude)>0&&Math.abs(u)<.39&&
   (Math.abs(Math.sin(longitude))<.058||Math.abs(Math.sin(longitude))<.29&&Math.cos(u*8*Math.PI)>.12);
  const grain=((i*31+j*53+i*j*7)%11-5)*1.45;
  const material=nz<.36?[38,18,16]:lace?[255,250,222]:seam?[59,27,20]:[176,78,37];
  const shade=nz<.36?.73:lace?.95:.53+.62*Math.round(diffuse*5)/5;
  let k=(48*j+i)*4;
  for(let ch=0;ch<3;ch++)data[k+ch]=material[ch]*shade+spec*42+grain;
  data[k+3]=255;
 }
 return data;
}
export function football(ctx,x,y,angle,roll,scale,man=1){
 const a=(Math.round(angle/tau*48)%48+48)%48,b=(Math.round(roll/tau*16)%16+16)%16,key=a*16+b;
 let c=bank.get(key);
 if(!c){
  c=document.createElement('canvas');c.width=c.height=48;
  const g=c.getContext('2d'),im=g.createImageData(48,48);im.data.set(surface(a*tau/48,b*tau/16));g.putImageData(im,0,0);
  if(bank.size>=160)bank.delete(bank.keys().next().value);bank.set(key,c);
 }
 const size=ballSize(scale,man);ctx.save();ctx.imageSmoothingEnabled=true;
 ctx.drawImage(c,Math.round(x-size/2),Math.round(y-size/2),size,size);ctx.restore();
}
// Match the player scale in landscape, with a small readability floor.
export const ballSize=(scale,man=1)=>Math.max(5,Math.round(scale*man*.68));
