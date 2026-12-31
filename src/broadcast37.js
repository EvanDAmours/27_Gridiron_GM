import {personality} from './gestures38.js';
import {pixText} from './arcade/pixfont.js';
import {lightingTier} from './light32.js';
const clamp=x=>Math.max(0,Math.min(1,x));
export function signature(p){
 return personality(p);
}
export function pulse(S,teams,g){
 if(!S?.ball||!teams?.user)return null;
 const ev=S.result||S.ev,dead=['done','tackle','fall'].includes(S.phase),e=S.ents?.[S.ball.holder];
 const stop=dead&&(ev?.type==='inc'||ev?.type==='sack'||ev?.downs||ev?.turnover||ev?.type==='int'||ev?.type==='fg_miss');
 const turn=e?.side==='def'&&S.phase==='carry';
 const surge=S.phase==='carry'&&e&&e.x-S.los>=12;
 const third=S.phase==='presnap'&&g?.down>=3;
 const power=dead&&ev?.pen?.accepted?0:dead&&ev?.td?1:turn||(dead&&ev?.turnover) ? .94:stop?.68:dead&&(ev?.firstDown||ev?.type==='fg')?.66:surge?.78:third?.43:0;
 if(!power)return null;
 const team=turn||stop||third?teams.opp:teams.user;
 return {ab:team?.ab,power,age:dead?Math.max(0,S.t-(S.endAt||S.t)+1):S.t,quiet:!!team?.isAway,third};
}
export function crowdLights(ctx,cam,wall,time,r){
 if(!r||wall<6||!lightingTier())return;
 const {W}=cam,t=Math.floor(time*9),k=r.quiet?.14:1;
 ctx.fillStyle='#fffce7';
 for(let i=0;i<r.power*k*W/58;i++){
  const x=(t*83+i*137)%W,y=(i*19+t*7)%Math.floor(wall);
  ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-1,1,3);
 }
}
export function statLine(g,ev,S){
 if(!ev||ev.pen?.accepted)return null;
 const picked=ev.type==='int'||ev.k==='int',sack=ev.type==='sack';
 const p=picked?ev.db||ev.player:sack?ev.rusher||S.tackler?.p:ev.player;
 if(!p||!(picked||sack||ev.td||ev.yards>=20))return null;
 const l=g.box?.[picked||sack?'a':'h']?.[p.id];
 if(!l)return null;
 const text=picked?(l.ints||0)+' INT   '+(l.pd||0)+' PD':sack?(l.sacks||0)+' SACK   '+(l.tkl||0)+' TKL':
 ev.passer||ev.k==='pass'?(l.rec||0)+' REC   '+(l.recYds||0)+' YDS   '+(l.recTD||0)+' TD':
 ev.k==='run'||ev.type==='run'?(l.rushAtt||0)+' CAR   '+(l.rushYds||0)+' YDS   '+(l.rushTD||0)+' TD':null;
 return text?{name:p.name,text}:null;
}
export function record(game,S,ev){
 if(!ev||ev.pen?.accepted||S.kind||game.mode==="replay")return;
 const line=statLine(game.g,ev,S),picked=ev.type==='int'||ev.k==='int';
 if(line&&game.banner&&!game.banner.stages)game.banner.sub=line.name.toUpperCase()+'   '+line.text;
 const rec=game.rec;
 if(!game.live||rec?.S!==S||!rec.frames.length||(ev.qtr??game.g.qtr)>2||game.halfShown)return;
 const points=ev.td?100:picked||ev.turnover?78:ev.type==='sack'?26:ev.yards||0;
 if(points<=0)return;
 const best=game.bestHalf??=[];
 if(best.length>=3&&points<=best[2].points)return;
 const end=rec.frames.at(-1).time,frames=rec.frames.filter((f,i)=>f.time>=end-3.1&&i%2===0);
 if(frames.length<2)return;
 const label=picked?'INTERCEPTION':ev.td?'TOUCHDOWN':ev.type==='sack'?'SACK':ev.turnover?'TURNOVER':ev.yards+' YARDS';
 best.push({points,frames,teams:rec.teams,board:rec.board,name:(line?.name||ev.db?.name||ev.player?.name||game.teams.user.ab)+'  /  '+label,q:ev.qtr||1});
 best.sort((a,b)=>b.points-a.points);best.length=Math.min(best.length,3);
}
export function interlude(game){
 if(game.cerNext||game.ceremony||game.held||game.two||game.mode==='replay')return false;
 if(game.live&&!game.halfShown&&game.g?.qtr===3&&!game.g.patPending){
  game.halfShown=true;
  const reel=game.bestHalf||[];game.bestHalf=[];
  if(!reel.length)return false;
  game.halfReel=reel;game.halfIndex=0;nextClip(game);return true;
 }
 return false;
}
export function nextClip(game){
 const item=game.halfReel?.[game.halfIndex++];
 if(!item){game.halfReel=null;return false}
 game.pendingReplay=item;game.startReplay();return true;
}
export function strip(ctx,W,H,title,copy,accent='#ffcd60'){
 const px=Math.max(1,Math.min(Math.floor(H/104),Math.floor((W-32)/(6*Math.max(title.length,copy.length)))));
 const w=Math.min(W-8,Math.max(title.length,copy.length)*6*px+22*px),h=23*px,x=Math.round((W-w)/2),y=Math.round(H*.96-h);
 ctx.fillStyle='#081122';ctx.fillRect(x,y,w,h);ctx.fillStyle=accent;ctx.fillRect(x,y,3*px,h);
 pixText(ctx,title,x+8*px,y+3*px,px,accent);pixText(ctx,copy,x+8*px,y+13*px,px,'#fff');
}
