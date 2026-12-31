// One reusable stadium panorama. Spectators are seeded independently of game RNG.
let cached;
function build(home,accent,away,label){
 const tile=typeof OffscreenCanvas==="function"?new OffscreenCanvas(1152,192):document.createElement('canvas');tile.width=1152;tile.height=192;
 const g=tile.getContext('2d'),fans=[];
 let seed=57013;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
 rect(0,0,1152,192,'#101b2b');
 const skins=['#9c6648','#d49669','#83492f','#e4b386','#bb825a'];
 const shirts=[home,home,home,home,away,accent,'#e6ecf2','#b4c0cc','#384e68','#152237'];
 for(const [top,rows,pitch,step] of [[1,13,4,5],[91,11,7,7]]){
  for(let r=0;r<rows;r++){
   const y=top+r*step;
   rect(0,y,1152,2,'#354558');
   for(let x=0;x<1152;x+=144){
    const tunnel=(x/144)%2===(top===1?0:1);
    rect(x,y,11,step,'#526171');rect(x,y,11,1,'#97a2ab');
    rect(x+5,y,1,step,'#253241');
    if(tunnel&&r===rows-4){rect(x+55,y-2,41,step*4+2,'#536578');rect(x+58,y,35,step*4,'#09121e');rect(x+70,y+1,10,2,'#6cd4af')}
    for(let i=x+13;i<x+142;i+=pitch){
     if((tunnel&&r>=rows-4&&i>=x+53&&i<x+97)||rand()<.026)continue;
     const fx=i+(r%2?2:0)+Math.floor(rand()*2),fy=y+Math.floor(rand()*3)-1,c=pick(shirts),skin=pick(skins),big=pitch===7;
     rect(fx,fy+2,pitch-1,step,c);rect(fx,fy+2,pitch-2,1,'#ffffff47');
     rect(fx+1,fy,big?3:2,big?3:2,skin);rect(fx+1,fy-1,big?4:2,big?2:1,pick([home,'#211e25','#172534','#e9e7db']));
     if(big&&rand()<.34)rect(fx+2,fy+4,2,2,'#ffffff99');
     if(big&&rand()<.1)fans.push([fx,fy,skin,rand()*7,rand()<.24]);
     else if(rand()<.16)rect(fx-1,fy-1,1,5,skin);
    }
   }
  }
  const shade=g.createLinearGradient(0,top,0,top+rows*step);
  shade.addColorStop(0,top===1?'#0a1c35b0':'#061426ae');shade.addColorStop(1,top===1?'#12253a77':'#0d203337');
  rect(0,top,1152,rows*step,shade);
 }
 // Suite glazing, edge lights, ribbon board, railings and padded field wall.
 rect(0,66,1152,25,'#0a1320');
 for(let x=0;x<1152;x+=16){rect(x,68,14,7,pick(['#354958','#405965','#223449']));rect(x,68,14,1,'#ffebbd');rect(x+3,72,3,3,'#112334')}
 rect(0,77,1152,11,home);rect(0,77,1152,1,'#b2dfff');rect(0,88,1152,2,'#040e18');
 g.font='900 9px sans-serif';g.textAlign='center';g.fillStyle='#fff';
 for(let x=0;x<1152;x+=144){
  g.fillStyle='#f7fbff';g.fillText(x%288?label:'MAKE SOME NOISE',x+72,86,80);
  for(let i=0;i<5;i++){rect(x+i*6,80,4,5,accent);rect(x+114+i*6,80,4,5,accent)}
 }
 rect(0,169,1152,23,'#101f32');rect(0,171,1152,20,home);
 for(let x=0;x<1152;x+=24){rect(x,163,2,8,'#b7c4d1');rect(x,171,1,21,'#00000050')}
 rect(0,163,1152,1,'#d8e4ea');rect(0,171,1152,2,'#ffffff44');rect(0,188,1152,4,'#071925');
 g.font='italic 900 13px sans-serif';g.fillStyle='#ffffffce';
 for(let x=144;x<1152;x+=288){
  g.fillStyle='#ffffffce';g.fillText(label,x,185,114);
  rect(x+79,179,130,3,accent);rect(x+79,182,130,1,'#ffffffbb');
 }
 const out={tile:tile.transferToImageBitmap?.()??tile,fans};
 if(out.tile===tile&&typeof createImageBitmap==='function')
  createImageBitmap(tile).then(image=>{out.tile=image}).catch(()=>{});
 return out;
}
function venue(cut){
 const args=[cut.homeColor||cut.color||'#164887',cut.accent||'#c73541',cut.awayColor||'#dde1ef',cut.homeName||cut.team||'HOME'];
 const key=args.join('|');
 if(cached?.key!==key)cached={key,...build(...args)};
 return cached;
}
// A row has a fixed height and setback. The four ends expand together at the corners.
export function stands(ctx,W,H,cam,cut){
 const bank=venue(cut),tile=bank.tile;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.fillStyle='#526b87';ctx.fillRect(0,0,W,cam.horizon);
 const strips=bank.strips??=[];
 if(!strips.length){
  for(let i=0;i<13;i++)strips.push([1+i*5,5,27-i*.94,23-i*.64,1.12]);
  strips.push([66,25,15,14.9,3.4]);
  for(let i=0;i<11;i++)strips.push([91+i*7,7,13-i*1.15,11.75-i*.86,1.32]);
  strips.push([168,24,0,2.63,2.63]);
 }
 for(const [src,h,back,high,rise] of strips){
  for(const [ax,az,bx,bz,count] of walls){
   const X=ax+Math.sign(ax)*back,Z=az+Math.sign(az-60)*back;
   const [x0,z0]=cam.local(X,Z),[x1,z1]=cam.local(bx+Math.sign(bx)*back,bz+Math.sign(bz-60)*back);
   if(Math.max(z0,z1)<.6||x1*z0<=x0*z1)continue;
   const dx=(x1-x0)/count,dz=(z1-z0)/count;
   for(let i=0;i<count;i++){
    const x=x0+i*dx,z=z0+i*dz;
    if(Math.max(z,z+dz)<.5||Math.min(x*cam.focal-W*.5*z,(x+dx)*cam.focal-W*.5*(z+dz))>0||Math.max(x*cam.focal+W*.5*z,(x+dx)*cam.focal+W*.5*(z+dz))<0)continue;
    const parts=Math.min(16,1+Math.floor(Math.abs(dz)*7/Math.max(1,Math.min(z,z+dz))));
    for(let j=0;j<parts;j++){
     const u=j/parts,v=(j+1)/parts,a=z+dz*u,b=z+dz*v;
     if(Math.min(a,b)<.25)continue;
     const [l,y]=cam.screen([x+dx*u,a,high]),[r,y2]=cam.screen([x+dx*v,b,high]);
     if(l>W||r<0||r<=l||Math.min(y,y2)>H)continue;
     const height=rise*cam.focal/Math.min(a,b);
     if(Math.max(y,y2)+height<0)continue;
     ctx.save();ctx.transform(1,(y2-y)/(r-l),0,1,l,y);
     ctx.drawImage(tile,(i%8+u)*144,src,144/parts,h,0,0,r-l+.65,height+.8);
     ctx.restore();
    }
   }
  }
  if(h!==7)continue;
  for(const [x,y,skin,phase,towel] of bank.fans){
   if(y<src||y>=src+h)continue;
   for(const [ax,az,bx,bz,count] of walls){
    for(let col=x/144;col<count;col+=8){
     const X=(ax+(bx-ax)*col/count)*(1+back/42),Z=60+(az-60+(bz-az)*col/count)*(1+back/78);
     const [lx,d]=cam.local(X,Z);if(d<2)continue;
     const [px,py]=cam.screen([lx,d,high-.28]);if(px<0||px>W||py<0||py>H)continue;
     const sc=cam.focal/d*.12,v=Math.sin(cut.age*5+phase);
     ctx.fillStyle=skin;ctx.fillRect(px-sc,py-(3+v)*sc,sc*1.5,(5+v)*sc);
     if(towel){ctx.fillStyle='#fff8dc';ctx.fillRect(px-3*sc,py-(3+v)*sc,7*sc,1.6*sc)}
    }
   }
  }
 }
 ctx.restore();
}
export const walls=[[-42,138,42,138,6],[42,138,42,-18,12],[42,-18,-42,-18,6],[-42,-18,-42,138,12]];

// Live side view. The origin is a projected yard marker, never a timer or
// parallax offset. Each row uses the same home artwork as the entrance.
export function liveCrowd(ctx,home,away,anchor,x0,x1,y0,y1,s,time,cheer){
 if(x1<=x0||y1<=y0||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined')return;
 const {tile,fans}=venue({team:home.ab,homeColor:home.clr,accent:home.ac,awayColor:away.clr,homeName:home.name?.toUpperCase()});
 const scale=Math.max(.31,Math.min(1.55,s*.041)),w=1152*scale,h=192*scale;
 const left=anchor+Math.floor((x0-anchor)/w)*w;
 ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
 ctx.imageSmoothingEnabled=true;
 const tick=Math.floor(time*9);
 for(let y=y1-h;y>y0-h;y-=h){
  for(let x=left;x<x1;x+=w){
   ctx.drawImage(tile,x,y,w+.35,h+.25);
   for(const [u,v,skin,phase,towel] of fans){
    const px=x+u*scale,py=y+v*scale;
    if(px<x0-4||px>x1+4||py<y0||py>y1+5)continue;
    const a=Math.sin(tick*.52+phase),lift=scale*(3+2*a+Math.min(1,cheer||0)*(4+2*Math.sin(u*.013-tick*.5)));
    ctx.fillStyle=skin;
    ctx.fillRect(px-scale,py+scale*3-lift,scale*1.6,lift+scale);
    ctx.fillRect(px+scale*5,py+scale*3-lift,scale*1.6,lift+scale);
    if(towel){ctx.fillStyle='#faf6e8';ctx.fillRect(px+scale*(-3+2*a),py+scale-lift,scale*9,scale*2)}
   }
  }
 }
 ctx.restore();
}
export function stadiumTile(cut){return venue(cut).tile}
