// Deterministic geometry classification. No random numbers or outcome changes.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const catchDurations={scoop:.58,body:.44,extend:.56,high:.64,jump:.74,toe:.72,shoulder:.68,shield:.56};
export const breakupDurations={swat:.40,rake:.42,tip:.56};
export function receptionGeometry(S,e,f=S.ball.flight){
 if(!e||!f?.to)return null;
 const dx=f.to.x-e.x,dy=f.to.y-e.y,sp=Math.hypot(e.vx||0,e.vy||0),fx=sp>.6?e.vx/sp:Math.sign(f.to.x-(f.from?.x??e.x))||1,fy=sp>.6?e.vy/sp:0;
 let defender=null,gap=Infinity;
 for(const d of Object.values(S.ents))if(d!==e&&d.side!==e.side&&!(d.down>0)){
  const v=Math.hypot(d.x-e.x,d.y-e.y);if(v<gap){gap=v;defender=d}
 }
 const heightDelta=((defender?.p?.ht??73)-(e.p?.ht??73))*.0254;
 // Existing passes use planar arrival spots. An explicit catchHeight in metres
 // takes precedence; otherwise infer a reach band from placement and pass type.
 const reach=Math.hypot(dx,dy),along=dx*fx+dy*fy,across=dx*fy-dy*fx;
 const height=Number.isFinite(f.catchHeight)?f.catchHeight:clamp((f.bullet?1.32:1.78)+(gap<1.7?heightDelta*.7:0)-(reach>1.3&&f.bullet?.43:0),.55,2.35);
 const boundary=Math.max(Math.abs(e.y),Math.abs(f.to.y))>25.25;
 const away=defender?Math.sign((defender.x-e.x)*fy-(defender.y-e.y)*fx):Math.sign(across)||1;
 let kind=boundary?'toe':f.backShoulder||along<-.7&&sp>2?'shoulder':height<1.05?'scoop':height>2.02?'jump':!f.bullet&&gap<1.65?'jump':height>1.65?'high':reach>1.05?'extend':gap<1.35?'shield':'body';
 return {source:f.from?Math.atan2(f.from.x-f.to.x,f.from.y-f.to.y)*180/Math.PI:undefined,kind,height,reach,along,across,gap,defender:defender?.key,away:away||1,entrySpeed:sp,vx:e.vx||0,vy:e.vy||0,heightDelta,boundary,heading:Math.atan2(fx,fy)*180/Math.PI};
}
export function breakupGeometry(S,d,f=S.ball.flight){
 const r=S.ents[f?.target],g=receptionGeometry(S,r,f);
 if(!g)return {kind:'swat',away:1};
 const trail=r&&((r.x-d.x)*(r.vx||1)+(r.y-d.y)*(r.vy||0))>0;
 return {...g,kind:g.height>1.8||!f.bullet&&g.heightDelta<-.06?'tip':trail&&g.gap<1.65?'rake':'swat'};
}
// Catch-specific balance recovery. It scales existing acceleration, never decides possession.
export function landingRecovery(g,age){
 const duration=g?.kind==='toe'?.64:g?.kind==='jump'?.62:g?.kind==='scoop'?.40:g?.kind==='high'?.45:.24;
 return age>=duration?1:clamp((g?.kind==='jump'?.48:g?.kind==='toe'?.42:.72)+age/duration*.58,.4,1);
}

// Signed field bearings. Turn the body partway into the pass, then unwind
// after possession. Keep one branch at the +/-180 seam on vertical routes.
const wrap=a=>((a+540)%360+360)%360-180;
export function catchView(g,heading){
 const delta=wrap((g.source??heading)-heading);
 const look=Math.abs(delta)>177?(heading>=0?-180:180):Math.abs(delta)>=158?Math.sign(delta)*165:Math.round(delta/30)*30;
 const open=Math.sign(look)*Math.min(100,Math.abs(look)*.61);
 return {look,open};
}
export function catchFacing(g,heading,u,pre=false,exit=90){
 const {open}=catchView(g,heading),t=Math.max(0,Math.min(1,pre?u:(u-.21)/.79)),s=t*t*(3-2*t);
 return wrap(heading+(pre?open*s:open+wrap(exit-heading-open)*s));
}
export function receptionPlan(g,h,exit=90){
 if(!Number.isFinite(g.source))return null;
 const heading=Math.round(h/45)*45;
 return {heading,...catchView(g,heading),exit:Math.round(exit/30)*30};
}
export function trackPass(d,plan,fx=1){
 if(!plan)return d;
 const pre=d.event==='approach45',u=d.eventStage/(pre?3:7),{heading,look,exit}=plan;
 const facing=catchFacing({source:heading+look},heading,u,pre,exit);
 const offset=wrap(facing-heading);
 d.gaze=fx*clamp(look-offset,-68,68)*(pre?.56+.44*u:1);
 d.catchYaw=fx*facing;
 return d;
}
