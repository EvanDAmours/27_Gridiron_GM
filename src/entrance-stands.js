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
     const fx=i+Math.floor(rand()*2),fy=y+Math.floor(rand()*3)-1,c=pick(shirts),skin=pick(skins),big=pitch===7;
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
export function stands(ctx,W,H,cam,cut){
 const {tile,fans}=venue(cut);
 // Each section occupies a fixed interval of the perimeter, with its base on
 // the field plane. Interpolate between projected edges with a vertical shear.
 ctx.save();ctx.imageSmoothingEnabled=true;
 ctx.fillStyle='#526b87';ctx.fillRect(0,0,W,cam.horizon);
 for(const [ax,az,bx,bz,count] of walls){
  const dx=(bx-ax)/count,dz=(bz-az)/count;
  for(let i=0;i<count;i++){
   const wx=ax+dx*i,wz=az+dz*i;
   const [x0,z0]=cam.local(wx,wz),[x1,z1]=cam.local(wx+dx,wz+dz);
   if(Math.max(z0,z1)<.3||x1*z0<=x0*z1)continue;
   if(Math.min(x0*cam.focal-W*.5*z0,x1*cam.focal-W*.5*z1)>0||
      Math.max(x0*cam.focal+W*.5*z0,x1*cam.focal+W*.5*z1)<0)continue;
   const src=i%8*144;
   const parts=Math.max(2,Math.min(48,Math.ceil(110*Math.abs(z1-z0)/Math.max(1,Math.min(z0,z1)))));
   for(let j=0;j<parts;j++){
    const u=j/parts,v=(j+1)/parts;
    const a=z0+(z1-z0)*u,b=z0+(z1-z0)*v;
    if(a<.25||b<.25)continue;
    const [left,base]=cam.screen([x0+(x1-x0)*u,a,0]),[right,end]=cam.screen([x0+(x1-x0)*v,b,0]);
    if(right<0||left>W||right<=left)continue;
    const height=22*cam.focal/((a+b)*.5);
    ctx.save();ctx.transform(1,(end-base)/(right-left),0,1,left,base);
    ctx.drawImage(tile,src+144*u,0,144/parts,192,0,-height,right-left+.7,height);
    ctx.restore();
   }
   for(const [x,y,skin,phase,towel] of fans){
    if(x<src||x>=src+144)continue;
    const u=(x-src)/144,depth=z0+(z1-z0)*u;
    if(depth<.5)continue;
    const [px,py]=cam.screen([x0+(x1-x0)*u,depth,(192-y)*22/192]);
    if(px<0||px>W||py<0)continue;
    const scale=cam.focal/depth*22/192,a=Math.sin(Math.floor(cut.age*12)/12*5+phase),lift=Math.round(3+a*2);
    ctx.fillStyle=skin;
    for(const k of [-1,5])ctx.fillRect(px+k*scale,py+(3-lift)*scale,scale*1.6,(lift+2)*scale);
    if(towel){ctx.fillStyle='#f5f4df';ctx.fillRect(px+(-3+a*2)*scale,py+(1-lift)*scale,9*scale,2*scale)}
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
    const a=Math.sin(tick*.52+phase),lift=scale*(cheer?7+2*a:3+2*a);
    ctx.fillStyle=skin;
    ctx.fillRect(px-scale,py+scale*3-lift,scale*1.6,lift+scale);
    ctx.fillRect(px+scale*5,py+scale*3-lift,scale*1.6,lift+scale);
    if(towel){ctx.fillStyle='#faf6e8';ctx.fillRect(px+scale*(-3+2*a),py+scale-lift,scale*9,scale*2)}
   }
  }
 }
 ctx.restore();
}
