// Field coordinates remain fixed as the camera follows the ball and possession reverses.
let cap=2.5;
/* Stadium shading is off (it read as glitchy on phones, and players flickered as their shading changed): the
   effects' tier is pinned at 0, so the field and the players are drawn flat; the resolution cap still adapts. */
export function lightingTier(){return 0}
export function renderLimit(){return cap}
let tier=2,slow=0,stable=0,samples=0,misses=0,limited=0;
const wear=new Map(),seen=new WeakSet();
let match=null,scene=null,budget=0;
const tiles=new Map();
export function resetLight(){
 cap=2.5;for(const c of tiles.keys())c.lit=null; tier=2;slow=stable=samples=misses=limited=0;wear.clear();tiles.clear();match=scene=null;
}
export function monitorFrame(interval,paint){
 if(interval<=0||interval>250)return;
 samples++;
 const late=interval>20||paint>12;
 if(late){misses++;slow+=3;stable=0}
 else{slow=Math.max(0,slow-1);stable++}
 if(slow>=9){
  if(tier>1)tier--;
  else if(cap>1)cap=cap>1.5?1.5:1;
  else tier=0;
  slow=stable=0
 }
 if(stable>300){
  if(tier<1)tier++;else if(cap<2.5)cap=cap===1?1.5:2.5;else tier=2;
  stable=slow=0
 }
 if(tier<2)limited++;
}
export function lightStats(){return {tier,cap,samples,misses,limited,tiles:tiles.size,dirty:wear.size}}
const clamp=t=>Math.min(1,Math.max(0,t));
export function fieldLight(ctx,cam,S,g,opts){
 if(match!==g){wear.clear();match=g}
 const night=!!opts.night,wet=opts.wx?.rain||0,snow=opts.wx?.snow||0,roof=g?.wx==='dome';
 const sun=!night&&!wet&&!snow&&!roof;
 const direction=cam.fx||1,origin=cam.toScreen(50,0)[0];
 const edge=origin+cam.s*(9-5*((g?.qtr||1)-1));
 const t=opts.time||0;
 scene={night,wet,sun,edge,t,cam,origin,direction,snow};
 budget=tier===2?5:tier===1?2:0;
 if(S?.phase==='tackle'&&S.result&&!seen.has(S.result)&&!roof&&!snow){
  seen.add(S.result);
  for(const e of [S.ents[S.ball.holder],S.tackler,S.assist]){
   if(e?.p?.id)wear.set(e.p.id,Math.min(3,(wear.get(e.p.id)||0)+(wet?2:1)));
  }
 }
 const {s,top,depth,W}=cam;
 const l=Math.max(0,origin-60*s),r=Math.min(W,origin+60*s);
 if(r<=l)return;
 ctx.save();ctx.beginPath();ctx.rect(l,top,r-l,depth);ctx.clip();
 if(sun&&lightingTier()){
  // The far upper deck casts a diagonal shadow with two narrow roof ribs.
  for(let i=0;i<3;i++){
   const x=edge-i*s*.5;
   ctx.beginPath();ctx.moveTo(x-90*s,top);ctx.lineTo(x+9*s,top);ctx.lineTo(x-9*s,top+depth);
   ctx.lineTo(x-90*s,top+depth);ctx.closePath();
   ctx.fillStyle=i?'rgba(11,23,61,.039)':'rgba(15,28,65,.17)';ctx.fill();
  }
 }else if(night||roof){
  ctx.fillStyle='rgba(14,32,74,.135)';ctx.fillRect(l,top,r-l,depth);
  if(lightingTier())for(const x of [-36,0,36]){
   const cx=origin+x*s,cy=top+depth*.5;
   if(cx+32*s<l||cx-32*s>r)continue;
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,32*s);
   glow.addColorStop(0,'rgba(205,236,255,.14)');glow.addColorStop(1,'rgba(169,205,255,0)');
   ctx.fillStyle=glow;ctx.fillRect(cx-32*s,top,64*s,depth);
  }
 }
 if(wet&&lightingTier()){
  ctx.fillStyle=night?'rgba(190,225,255,.22)':'rgba(194,219,231,.16)';
  for(let j=0;j<106;j++){
   const x=origin+((j*47.37)%119-59)*s;
   if(x<l||x>r)continue;
   const y=top+depth*((j*67)%107)/107;
   ctx.fillRect(Math.round(x),Math.round(y),s*(.4+.24*(j%5)),Math.max(1,s*.075));
   if((j+Math.floor(t*3))%5===0)ctx.fillRect(Math.round(x+s*.3),Math.round(y+2),s*.6,1);
  }
 }
 ctx.restore();
}
function shadeAt(x,y){
 const {cam,edge,sun}=scene;
 return sun?clamp(.5+(edge+cam.s*(9-18*(y-cam.top)/cam.depth)-x)/(cam.s*2)):0;
}
// The two shadow ellipses, drawn once per size and light into a little sprite and stamped from then on (two
// translucent ellipse fills per player per frame were the biggest single cost of a frame on a phone).
const shadowSprites=new Map();
function shadowSprite(s,night){
 const key=Math.round(s*4)+(night?'n':'d');let sp=shadowSprites.get(key);if(sp)return sp;
 const q=Math.round(s*4)/4,a=night?.48:.26,rx=q*(.69+a*.94),pad=2;
 const left=Math.ceil(q)+pad,w=Math.ceil(left+q*1.6)+pad,top=Math.ceil(q*.5)+pad,h=Math.ceil(top+q*.7)+pad; /* (room for the long ellipse, rotated, at night) */
 const cv=document.createElement('canvas');cv.width=Math.max(1,w);cv.height=Math.max(1,h);const g=cv.getContext('2d');
 g.fillStyle=night?'rgba(0,7,25,.25)':'rgba(5,18,29,.22)';
 g.beginPath();g.ellipse(left+q*a*.8,top+q*.13,rx,q*.29,.16,0,Math.PI*2);g.fill();
 g.fillStyle='rgba(5,16,23,.21)';g.beginPath();g.ellipse(left,top,q*.64,q*.19,0,0,Math.PI*2);g.fill();
 sp={cv,ox:left,oy:top};if(shadowSprites.size>24)shadowSprites.clear();shadowSprites.set(key,sp);return sp;
}
export function castShadow(ctx,cam,x,y){
 const [sx,sy]=cam.toScreen(x,y),s=cam.s*(cam.man||1);
 if(sx< -4*s||sx>cam.W+4*s)return;
 if(typeof document!=='undefined'){const sp=shadowSprite(s,!!scene.night);ctx.drawImage(sp.cv,Math.round(sx-sp.ox),Math.round(sy-sp.oy));return}
 const a=scene.night?.48:.26;
 ctx.fillStyle=scene.night?'rgba(0,7,25,.25)':'rgba(5,18,29,.22)';
 ctx.beginPath();ctx.ellipse(sx+s*a*.8,sy+s*.13,s*(.69+a*.94),s*.29,.16,0,Math.PI*2);ctx.fill();
 {ctx.fillStyle='rgba(5,16,23,.21)';ctx.beginPath();ctx.ellipse(sx,sy,s*.64,s*.19,0,0,Math.PI*2);ctx.fill()}
}
// Cache small transparent sprite variants. No framebuffer reads, filters or pixel loops.
export function litCell(c,e,screen,action,heading){
 if(!lightingTier()||!scene||!c.atlas||!c.w||typeof document==='undefined')return c;
 const [x,y]=screen;
 const shade=Math.round(shadeAt(x,y)*2),dirty=wear.get(e.p?.id)||0;
 const upright=!/contact|dive|slide|layout|block|snapper|holder/.test(action);
 const gleam=tier===2&&upright&&shade<2&&(e.key==='QB'||e.key==='X'||e.key==='Z'||action==='carry'||action==='pocket');
 if(!shade&&!dirty&&!gleam&&!scene.night)return c;
 const band=gleam?1+Math.round(1+Math.sin(scene.t*2.3+heading*.032+x*.001)):0;
 const key=shade+3*dirty+12*band+48*Number(scene.night);
 if(c.lit?.key===key)return c.lit.cell;
 if(budget<=0)return c.lit?.shade===shade?c.lit.cell:c;
 budget--;
 let cv;
 if(c.lit){tiles.delete(c);cv=c.lit.cell.atlas}
 else if(tiles.size>=128){
  const old=tiles.keys().next().value;cv=old.lit.cell.atlas;old.lit=null;tiles.delete(old);
 }else cv=document.createElement('canvas');
 cv.width=c.w;cv.height=c.h;
 const g=cv.getContext('2d');g.drawImage(c.atlas.im||c.atlas,c.x,c.y,c.w,c.h,0,0,c.w,c.h);
 g.globalCompositeOperation='source-atop';
 if(shade||scene.night){
  g.fillStyle=shade===2?'rgba(13,29,71,.26)':shade?'rgba(22,40,83,.13)':'rgba(102,154,225,.065)';
  g.fillRect(0,0,c.w,c.h);
 }
 const mid=72-c.ox,upper=108-c.oy;
 if(upright&&dirty){
  g.fillStyle=scene.wet?'rgba(76,50,28,.49)':'rgba(80,94,33,.38)';
  for(let j=0;j<dirty*4;j++)g.fillRect(mid+(j*7%15)-7,upper-25+(j*11%16),2+j%3,2);
 }
 if(gleam){
  const cx=mid+Math.round(Math.sin(heading*Math.PI/180)*3);
  const top=c.w===96?upper-77:0;
  g.fillStyle=scene.night?'rgba(209,244,255,.58)':'rgba(255,247,209,.43)';
  g.fillRect(cx-7+band*2,top+4,4,2);
  g.fillStyle='rgba(208,237,255,.35)';g.fillRect(cx+(heading<0?-8:4),top+10+band%2,5,1);
  g.fillStyle=heading>0?'rgba(10,22,55,.12)':'rgba(250,244,220,.09)';
  g.fillRect(mid-11,upper-50,7,13);
 }
 g.globalCompositeOperation='source-over';
 const cell={atlas:cv,x:0,y:0,w:c.w,h:c.h,ox:c.ox,oy:c.oy};
 c.lit={cell,key,shade};tiles.set(c,true);
 return cell;
}
