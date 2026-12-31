// Track a defender already chasing a downfield target. Read the projected
// separation early, before the receiver brakes for the underthrow.
export const readTime=.52,secureTime=.34;
export const readStage=eta=>Math.min(7,Math.max(0,Math.floor(8*(1-eta/readTime)+1e-6)));
export const pickStage=t=>Math.min(4,Math.max(0,Math.floor(5*t/secureTime+1e-6)));
export function trailRead(S,last){
 const f=S.ball.flight,r=S.ents[f?.target];
 if(!r||f.kick||f.tipped||!f.from||!f.to||r.side!=='off')return null;
 const eta=f.t0+f.T-S.t,dx=f.to.x-f.from.x,dy=f.to.y-f.from.y,len=Math.hypot(dx,dy);
 if(eta<-.04||eta>.78||Math.abs(dx)<6||len<8)return null;
 const along=(x,y)=>(x*dx+y*dy)/len;
 const near=e=>Math.hypot(e.x-f.to.x,e.y-f.to.y);
 const valid=d=>d&&d.side==='def'&&!(d.down>0)&&d.mode!=='blitz'&&near(d)<2.45+Math.max(0,eta)*(d.top||9);
 if(last&&last.t0===f.t0&&last.target===r.key&&valid(S.ents[last.key]))return last;
 const speed=along(r.vx||0,r.vy||0);
 const short=along(r.x-f.to.x,r.y-f.to.y)+Math.max(0,speed)*eta;
 if(short<.85||speed<1.4&&r.x*Math.sign(dx)<=f.to.x*Math.sign(dx))return null;
 let best=null,cost=Infinity;
 for(const d of Object.values(S.ents)){
  if(!/^(CB|S\d|DB)/.test(d.key)||!valid(d))continue;
  const gap=along(r.x-d.x,r.y-d.y),lane=Math.abs((r.y-d.y)*dx-(r.x-d.x)*dy)/len;
  if(gap<.35||gap>6||lane>2.6||along(d.vx||0,d.vy||0)<.65)continue;
  const score=near(d)+lane+(S.cover?.[r.key]===d.key?-1.2:0);
  if(score<cost){best={key:d.key,target:r.key,t0:f.t0,heading:Math.sign(dx)*90};cost=score}
 }
 return best;
}
