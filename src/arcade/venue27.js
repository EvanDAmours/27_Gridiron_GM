// End sections are seen in profile. Columns rise away from the end line,
// with the nose, cap brim and hands pointing toward the field.
const bowls=new Map();
export function endBowl(ctx,cam,home,away,wall,left,y0,y1,time,cheer){
 const scale=Math.min(1.45,Math.max(.42,cam.s*.049)),dir=left?1:-1;
 const key=[home.ab,away.ab,dir,cheer].join('|');
 let cv=bowls.get(key);
 if(!cv){
  cv=document.createElement('canvas');cv.width=216;cv.height=336;
  const g=cv.getContext('2d'),rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(dir===1?216-x-w:x,y,w,h)};
  let seed=867;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const colors=[home.clr,home.clr,home.clr,home.ac,away.clr,'#edf1e7','#69809a','#253547'];
  rect(0,0,216,336,'#142235');
  for(let i=17;i>=0;i--){
   const x=i*12;
   rect(x,0,2,336,'#425571');
   for(let y=0;y<336;y+=168){
    const step=y+22-Math.floor(i*1.2);
    rect(x,step,12,19,'#536378');rect(x,step,12,3,'#97a5ae');
    rect(x,step+9,12,2,'#bac3cb');rect(x,step+15,12,4,'#243345');
    if(i%3===0)rect(x,step-5,2,19,'#d1d4c8');
    rect(x,step-6,12,2,'#b7c6cf');
    for(let j=0;j<12;j++){
     const py=step+21+j*12+(rand()*2|0),shirt=colors[rand()*colors.length|0],skin=['#9f6146','#d69b72','#75452f','#e3b68f'][rand()*4|0];
     const cap=rand()<.5,up=rand()<.28;
     rect(x+8,py+6,3,9,'#415676');rect(x+1,py+9,8,6,'#101e2c');
     rect(x+3,py+4,6,8,shirt);rect(x+3,py+4,5,1,'#ffffff52');
     rect(x+2,py,5,5,skin);rect(x+1,py+2,2,2,skin);
     rect(x+5,py,3,4,'#271f24');rect(x+(cap?0:2),py-1,cap?8:5,2,cap?shirt:'#211e20');
     rect(x+1,py+7,5,2,shirt);
     if(up||cheer){const lift=cheer?7+(cheer+j)%2*3:4;rect(x,py+8-lift,2,lift,skin);if(j%4===0)rect(x-2,py+7-lift,6,2,'#fff8cb')}
     else rect(x,py+8,3,2,skin);
    }
   }
   if(i%9===8){rect(x+8,0,4,336,home.clr);rect(x+8,0,1,336,'#c6ced3')}
  }
  if(bowls.size>=6)bowls.clear();bowls.set(key,cv);
 }
 ctx.save();ctx.imageSmoothingEnabled=true;
 const w=cv.width*scale,h=cv.height*scale;
 for(let dx=0;dx<(left?wall:cam.W-wall);dx+=w)
  for(let y=y0;y<y1;y+=h)ctx.drawImage(cv,wall-dir*dx-(left?w:0),y,w+.3,h+.3);
 ctx.restore();
}
let tile;
export function pitch(ctx,cam,teams,at){
 const {s,top,depth}=cam;
 if(!tile){
  tile=document.createElement('canvas');tile.width=384;tile.height=192;
  const g=tile.getContext('2d');let seed=123;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [n,w,h,c] of [[280,8,3,'#092c2415'],[420,5,3,'#85b96716']]){
   g.fillStyle=c;for(let i=0;i<n;i++)g.fillRect(rand()*384|0,rand()*192|0,w,h);
  }
 }
 ctx.save();
 for(let yd=-10;yd<110;yd+=5){
  const l=Math.min(at(yd),at(yd+5)),width=5*s+.5;
  const t=yd<0?teams.user:yd>=100?teams.opp:null;
  ctx.fillStyle=t?t.clr:yd%10?'#358455':'#2d774d';ctx.fillRect(l,top,width,depth);
  if(t){ctx.fillStyle='#07183042';ctx.fillRect(l,top,width,depth)}
 }
 const l=Math.min(at(-10),at(110)),w=s*120;
 ctx.beginPath();ctx.rect(l,top,w,depth);ctx.clip();
 const pattern=ctx.createPattern(tile,'repeat');
 ctx.save();ctx.beginPath();ctx.rect(Math.min(at(0),at(100)),top,100*s,depth);ctx.clip();ctx.translate(l,top);ctx.scale(s/26,s/32);ctx.fillStyle=pattern;ctx.fillRect(0,0,3121,depth*32/s+1);ctx.restore();
 const light=ctx.createLinearGradient(0,top,0,top+depth);
 light.addColorStop(0,'#031a2a21');light.addColorStop(.46,'#b6dd8710');light.addColorStop(1,'#03162c19');
 ctx.fillStyle=light;ctx.fillRect(l,top,w,depth);
 for(const [end,team] of [[-10,teams.user],[110,teams.opp]]){
  const x=at(end),dx=(at(end<0?0:100)-x)/10;
  ctx.fillStyle=team.ac||'#f4f1df';ctx.fillRect(x,top,dx*.42,depth);
  ctx.fillStyle='#f8f6e6';ctx.fillRect(x+dx*.43,top,dx*.09,depth);
 }
 ctx.restore();
}
// The single support bends over the end line. Project the crossbar at a
// slight oblique angle so both uprights remain distinct in the side view.
export function goalPost(ctx,cam,ex,back,team,time){
 const {s,sq}=cam,sign=back*cam.fx,[x,y]=cam.toScreen(ex,0);
 if(x<-5*s||x>cam.W+5*s)return;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 const base=sign*2.05,h=-3.18;
 const pole=(a,b,r)=>{
  for(const [width,color,offset]of [[r+.065,'#775622',0],[r,'#ffcf28',0]]){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineWidth=width;ctx.moveTo(a[0]+offset,a[1]);ctx.lineTo(b[0]+offset,b[1]);ctx.stroke();
  }
 };
 ctx.fillStyle='#04182655';ctx.beginPath();ctx.ellipse(base,.03,.77,.21,0,0,Math.PI*2);ctx.fill();
 for(const [w,c] of [[.38,'#775622'],[.29,'#ffcf28']]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(base,-1.7);ctx.lineTo(base,-2.02);ctx.bezierCurveTo(base,h-.08,sign*.97,h,0,h);ctx.stroke();
 }
 ctx.fillStyle='#0c1831';ctx.fillRect(base-.44,-2.05,.88,2.05);
 ctx.fillStyle=team.clr;ctx.fillRect(base-.38,-1.99,.67,1.93);
 ctx.fillStyle=team.ac||'#fff';ctx.fillRect(base-.38,-.32,.76,.15);
 const far=[-sign*1.16,h-3.08*sq],near=[sign*1.16,h+3.08*sq];
 for(const [i,a] of [far,near].entries()){
  if(i)pole(far,near,.215);
  const top=a[1]-6.95;
  pole(a,[a[0],top],.165);
  const flutter=.12*Math.sin(time*6+i);
  ctx.fillStyle='#ff4829';ctx.beginPath();ctx.moveTo(a[0],top);ctx.lineTo(a[0]+.91,top+flutter);ctx.lineTo(a[0]+.8,top+.18+flutter);ctx.lineTo(a[0],top+.17);ctx.fill();
 }
 ctx.restore();
}
