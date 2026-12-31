// Presentation clock in seconds, anchored at the engine's launch point.
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x));
export function sequence(seconds,man=1){
 const t=Math.max(0,seconds),phase=times=>times.reduce((n,a)=>n+(t>=a),0);
 const run=ease((t-.05)/.605)**1.36,follow=ease((t-.755)/.405);
 const C=phase([.035,.068,.1,.154,.212]);
 const H=phase([.19,.31,.375,.425,.49,.565,.702,.81]);
 const K=phase([.055,.147,.233,.321,.409,.497,.57,.637,.686,.72,.785,.94,1.16]);
 const load=ease(t/.11),snap=sat((t-.11)/.25),set=ease((t-.36)/.19);
 return {
  C:{cat:'longsnap',stage:C,x:8,y:-.6},
  H:{cat:'placement',stage:H,x:-1.32*man,y:-.16*man},
  K:{cat:'placekick',stage:K,x:-.67*man-3.36*(1-run)+1.54*follow,y:3.55-3.37*run+.25*follow},
  ball:t>=.7?null:{x:(8+(.86-1.15*load)*man)*(1-snap)+.075*man*(snap-set),y:-.6+.6*snap,
   z:.46+.26*load+.71*snap+.28*Math.sin(Math.PI*snap)-1.12*set,
   pitch:-.18-.21*load+.39*snap-1.53*set,roll:snap*18+set*1.2}
 };
}
export function kickArt(S,motion,man=1){
 if(S.kind!=='fg'||S.landed||S.phase==='done')return null;
 const f=S.ball.flight,spot=f?.from||S.ball,t=f?S.t-f.t0+.7:0,q=sequence(t,man);
 for(const k of ['C','H','K']){
  const m=motion.get(k),e=S.ents[k],a=q[k];
  if(!m||!e||k==='C'&&t>=.27)continue;
  m.act={cat:a.cat,stage:a.stage,heading:90};
  if(k!=='C')m.shift=m.kickOffset=[spot.x+a.x-e.x,spot.y+a.y-e.y];
 }
 return q.ball&&S.ball.holder!=null?{...q.ball,x:spot.x+q.ball.x,y:spot.y+q.ball.y}:null;
}
