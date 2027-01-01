import {quarterback52} from './quarterback52.js';
import {rig,blendRig,twoBone,add,mul,lerp,norm} from '../v26/rig.js';
import {lineRig} from '../v26/linePlay.js';
const C=x=>Math.min(1,Math.max(0,x)),S=x=>C(x)**2*(3-2*C(x));
export function sample(group,name,u,i,role){
 if(group==='52')return quarterback52(name,u);
 const build=['OL','DL'].includes(role)?'power':/WR|DB/.test(role)?'lean':'balanced';
 const R=n=>rig(n,build,{role}),seq=(n,t=u,N=8)=>R(n+'_'+(1+Math.min(N-1,Math.floor(C(t)*N)))),mix=(a,b,t)=>blendRig(a,b,C(t),'sequence',{ball:'none'});
 const r=(a,b)=>S((u-a)/(b-a)),wave=(a,b,c,d)=>r(a,b)*(1-r(c,d)),w=wave(0,.32,.64,1),q=Math.sin(Math.PI*u);
 const run=(ball=false,t=u)=>seq(ball?'runhuman_ball':'runhuman',(t*2)%1,24),stance=()=>R('stance_'+role);
 let p=seq('idle'),yaw=0,x=0,y=0,z=0,pitch=0,roll=0,head=0;
 const reach=(idx,l,f,h,t=1,open=true)=>{
  const a=p.arms[idx],goal=lerp(a.hand,p.loc(l,f,h),t),[elbow,hand]=twoBone(a.shoulder,goal,.315,.275,add(mul(p.X,idx?.8:-.8),mul(p.up,-.5)));
  p.arms[idx]={...a,elbow,hand,open,relaxed:false,handIntent:open?'press':'relax'};
 };
 const both=(f,h,t=w,l=.13)=>{for(let j=0;j<2;j++)reach(j,(j?1:-1)*l,f,h,t)};
 if(group==='48A'){
 if(['mike','direct','change','check','gloves','bounce'].includes(name))p=mix(stance(),p,(role==='OL'?.54:.43)*w);
 if(name==='mike'||name==='direct'){
  if(i){yaw=180;head=18*w;p=stance();y=1.55}
  else{y=-1.55;reach(1,name==='mike'?.12:.65,.78,.47+.08*Math.sin(u*7),w);head=24*w;if(name==='direct')reach(0,-.52,.34,.48,w)}
 }else if(name==='change'){x=(i-.5)*1.35;y=(i-.5)*.72;head=(i?-1:1)*42*w;reach(i,i?.32:-.32,.31,.54,wave(i*.2,.43,.56,.88))}
 else if(name==='check'){head=-55*w;yaw=27*w;reach(1,.42,.25,.75,w)}
 else if(name==='gloves'){head=-18*w;pitch=12*w;reach(1,.05,.35,.22,w,false);reach(0,.015+.08*Math.sin(u*16),.32,.28,w)}
 else if(name==='bounce'){y=(i-.5)*2.4;yaw=i*180;z=.038*Math.sin(Math.PI*u*2+i*.8)**2;p=mix(stance(),seq('idle'),z*6)}
 else if(name==='help'){
  const up=r(.25,.88),g=wave(.03,.24,.76,1);
  if(i){y=.54-.13*up;yaw=180;p=mix(R('stance_OL'),R('model_stand'),up);pitch=16*(1-up);reach(1,.18,.61,.21+.15*up,g)}
  else{pitch=26*g*(1-up);y=-.54-.14*up;reach(0,-.18,.62,.04+.31*up,g)}
 }else if(name==='bump'){yaw=i*180;y=(i-.5)*(1.62-.64*w);reach(i,i?.08:-.08,.55,.59,wave(.12,.44,.57,.9),false);z=.04*Math.sin(Math.PI*r(.25,.75))}
 else if(name==='incomplete'){both(.36,.28,w,.07+.68*r(.26,.55));head=15*Math.sin(10*u)*w}
 else if(name==='drop'){both(.25,.78,w,.19);head=16*Math.sin(13*u)*w;pitch=14*w}
 else if(name==='clock'){head=-43*w;p.headAxis=norm([0,-.36*w,1])}
 else if(name==='words'){y=(i-.5)*1.32;yaw=i*180;head=13*w*Math.sin(u*14);reach(1,.25,.47,.34,i?wave(.34,.6,.74,1):wave(.02,.23,.35,.6))}
 else if(name==='tired'){p=mix(p,R('stance_RB'),w);pitch=17*w;for(let j=0;j<2;j++)reach(j,j?.21:-.21,.32,-.28+.02*Math.sin(13*u),w)}
 }else if(group==='48B'){
 yaw=50*Math.sin(2*Math.PI*u);head=-yaw*.32;
 if(name==='grip')p=run(true,u*.5);
 if(name==='open')both(.44,.56,w,.4);
 if(name==='chain')p=seq('ready_WR');
 }else if(group==='49'){
 const def=i%2,late=r(.48,.98),wrap=name==='pull'||name==='lead',meet=wrap?.53:.24,a=r(0,meet),climb=name==='double',shed=name==='shed',fall=name==='pancake';
 yaw=def?180:0;y=(def?.52:-.52)+.56*late-.25;
 if(i===3){y=3.65;x=-1.2;yaw=155}
 else if(i===2){x=-1.05-.48*q;y+=2.55*late;yaw=32*(1-late)}
 else if(!def){y-=(wrap?2.65:.52)*(1-a);x=(name==='pull'?1.9:name==='reach'?-1:0)*(1-a);yaw=(name==='pull'?46:name==='reach'?-31:0)*(1-a)}
 if(name==='stalk'){x+=(def?1:-1)*.45*(1-a);yaw+=(def?20:17)*(1-a)}
 if(shed&&i===1){x=-.93*late;y-=1.85*late;yaw+=42*q}
 if(fall){pitch=def?-88*late:28*late;if(def)y+=.43*late}
 const mode=i===3&&u<.78?'getoff':u<meet?(def?'getoff':'drive_set'):u<meet+.12?'strike':shed&&late>.05?(def?'rip':'recover'):def?'resist':'drive';
 p=lineRig({role,build,line:[mode,Math.floor(u*24)%8,2,def?1:-1,0,Math.floor(3*a),4,55,Math.floor(u*12)%4,1,+climb,Math.round(5*late)]});
 if(wrap&&!def&&u<meet||i===2&&late>.04&&late<.94||shed&&def&&late>.6)p=run();
 if(i===3&&u<.74||wrap&&def&&u<meet)p=stance();
 }else if(group==='50'){
 const wait=name==='hesitate'?.27:name==='jam'?.22:.06,t=C((u-wait)/(1-wait)),a=r(wait,.52),late=r(.52,.96),turn=r(.24,.6),fake=name==='doublemove',cut=name==='under',press=['jam','swipe','trail'].includes(name);
 y=-2.72+5.25*t+(i?1.05-.45*turn:0);x=(i?-.54:.54)*a;
 if(i){yaw=180*(1-turn);p=u<.24?seq('cb_pedal',u/.24,20):u<.6?seq('cb_open_left',turn,10):run(false,t);head=48*late;
 if(name==='hips')yaw+=25*q;
 if(cut){x+=1.64*late;y+=.68*late;yaw-=47*q*late;both(.48,.58,late)}
 if(fake){x-=.6*q;y-=.78*late}
 }else{p=u<wait?stance():run(false,t);yaw=-26*Math.sin(2*Math.PI*t);if(name==='split')x+=.42*wave(0,.15,.18,.38);
 if(name==='dip'){roll=28*w;pitch=14*w}
 if(fake){x+=1.32*Math.sin(Math.PI*late);yaw-=43*Math.sin(2*Math.PI*late);if(u>.5&&u<.82)p=seq('routecut_left',(u-.5)/.32)}
 if(name==='hesitate')pitch=-10*wave(.02,.16,.24,.38)}
 if(press){const h=name==='trail'?w:wave(.01,.18,.28,.51);if(name==='jam'&&i)both(.59,.48,h);else reach(i?0:1,i?-.35:.35,name==='trail'?.23:.55,.42+.22*Math.sin(u*14),h);if(name==='jam'&&!i)pitch=-12*h}
 }else{
 const late=r(.38,.78),jump=name==='jumpcut',slow=name==='stutter'||name==='dead',t=slow?u-.11*Math.sin(2*Math.PI*(u-.5))/Math.PI:u;
 p=run(!i,t);y=4.4*(t-.5);
 if(name==='lean'){x=1.3*u*u;roll=17*q;yaw=-35*u}
 if(jump||slow){x=(jump?1.25:name==='dead'?-.93:.52)*late;roll=(jump?16:-15)*q;yaw=(jump?-34:29)*w;if(jump)z=.165*Math.sin(Math.PI*late)}
 if(name==='lower')pitch=30*w;
 if(name==='skinny'){yaw=62*w;roll=9*w}
 if(name==='arm'){if(i){yaw=180;y=1.5-1.36*u+1.75*late;x=.36+.72*late;pitch=-26*late;p=seq('ready_DB')}else reach(1,.38,.68,.48,w)}
 if(name==='switch')p.transferProgress=late;
 if(name==='pylon'||name==='forward'){pitch=(name==='pylon'?66:87)*late;z=.21*Math.sin(Math.PI*late);if(name==='pylon'){reach(0,-.18,.48,.91,late);p.extendTrial=late}}
 }
 p.headTurn=(p.headTurn||0)+head;
 return {p,role,build,x,y,yaw,pitch,roll,z}
}
