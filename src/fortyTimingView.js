// Shared production renderer + playable HTML preview. Visuals only.
import {drawCombineScene,drawCombineAthlete} from './combineAnimation.js';
import {pixText} from './arcade/pixfont.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const t=(c,s,x,y,z=1,col='#eef3f7',align='left')=>pixText(c,s,x,y,z,col,align);
const ratingColor=g=>g==='perfect'?'#ffd166':g==='good'?'#66e6a4':'#ff8b75';
export function drawFortyTiming(c,rig,s,W=320,H=168){
  drawCombineScene(c,'forty',W,H);
  // Visible checkpoint along the runner's route, only while it is relevant.
  const next=s.plan[s.checkpoint];
  if(next&&(s.phase==='run'||s.phase==='timing')){
    const x=20+next.yd*7;
    c.save();c.globalAlpha=s.phase==='timing'?.22:.11;box(c,x-4,75,8,73,'#ffda6c');c.restore();
    for(let y=77;y<147;y+=7)box(c,x,y,1,3,'#f8d77a');
  }
  for(let i=0;i<=8;i++)t(c,String(i*5),21+i*35,151,1,'#e9f3e9','center');
  const x=Math.max(40,Math.min(298,20+s.yd*7))-24,active=s.phase==='run'||s.phase==='timing';
  const coasting=s.phase==='done'&&s.finishAge<.58;
  // Start on a normal, upright sprint keyframe. The ready and countdown
  // phases hold it until GO, then the same stride cycle advances continuously.
  // Never pass a low amount: that would blend the old three-point stance
  // back into the first few yards. The game clock and gate states are unchanged.
  const pose=s.phase==='done'&&!coasting?'stand':'run';
  const finishStep=coasting?.65*(1-Math.pow(1-s.finishAge/.58,2)):0;
  drawCombineAthlete(c,rig,x,60,pose,.94+s.step+finishStep,{dir:1,amount:1});
  // Main HUD matches the existing combine menu's yellow, navy and cream.
  box(c,0,0,W,27,'#142438');
  const title=s.phase==='timing'?'SLOW MOTION':s.phase==='done'?'OFFICIAL TIME':s.phase==='set'?'GET SET':s.phase==='ready'?'40 YD DASH':s.t<.35?'GO!':'40 YD DASH';
  t(c,title,8,7,2,s.phase==='timing'?'#ffd166':s.t>0&&s.t<.35?'#63e29a':'#edf1f5');
  t(c,s.t.toFixed(2),W-8,5,3,'#ffb300','right');
  // No timing meter on ordinary running segments. Four discrete indicators
  // communicate progress without asking the player to spam the input.
  box(c,25,30,270,27,'#142438');box(c,25,30,270,1,'#6b8b9c');box(c,25,56,270,1,'#0e1c2b');
  if(s.phase==='timing'&&s.gate){
    const g=s.gate,mx=37,mw=246,my=41,mh=10;
    t(c,g.name+'  '+(g.index+1)+'/4',37,33,1,'#e7eef6');
    t(c,'HIT GOLD',283,33,1,'#ffd166','right');
    box(c,mx-2,my-1,mw+4,mh+2,'#091526');box(c,mx,my,mw,mh,'#8d4848');
    const center=mx+mw*g.center,good=mw*g.good/g.duration,perfect=mw*g.perfect/g.duration;
    box(c,center-good,my,2*good,mh,'#39836b');box(c,center-perfect,my,2*perfect,mh,'#ffbd24');
    box(c,center,my,1,mh,'#fff0b8');
    const marker=mx+mw*clamp(g.elapsed/g.duration);
    box(c,marker-2,my-2,5,mh+4,'#071321');box(c,marker-1,my-2,3,mh+4,'#f6f4ed');
  }else{
    const label=s.phase==='ready'?'4 TIMED STRIDES':s.phase==='set'?'WAIT FOR GO':s.phase==='done'?s.results.filter(r=>r.grade==='perfect').length+' OF 4 PERFECT':s.feedback?s.feedback.label:next?'NEXT '+next.yd+' YD':'RUN THROUGH THE LINE';
    const col=s.feedback?ratingColor(s.feedback.grade):s.phase==='done'?'#ffd166':'#e0eaf1';
    t(c,label,37,34,1,col);
    if(s.feedback){t(c,'+'+s.feedback.penalty.toFixed(2)+' SEC',283,34,1,col,'right');}
    else if(next&&active)t(c,s.checkpoint+'/4 COMPLETE',283,34,1,'#a1bdcf','right');
    const gap=4,w=58;
    for(let i=0;i<4;i++){
      const r=s.results[i],px=37+i*(w+gap);box(c,px,45,w,6,'#314857');
      if(r)box(c,px,45,w,6,ratingColor(r.grade));
      else if(i===s.checkpoint&&active)box(c,px,45,w,2,'#ffbd24');
    }
  }
  if(s.phase==='done')t(c,'40 YDS',160,66,2,'#ffdd81','center');
}
