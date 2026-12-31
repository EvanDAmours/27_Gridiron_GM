// V11 motion sequencing. Pure timing functions, independent of rendering/game events.
const cap=(u,a=0,b=1)=>Math.max(a,Math.min(b,u));
export const phaseIndex=(clock,fps,count,phase=0)=>1+((Math.floor(clock*fps+phase)%count+count)%count);
export const stageIndex=(progress,count)=>1+Math.min(count-1,Math.floor(cap(progress)*count));
const offset=id=>((id*37+11)%83)/83;
export const readyPose=(position,clock,id=0)=>'ready_'+position+'_'+phaseIndex(clock,2.65+(id%3)*.18,8,offset(id)*8);
export const idlePose=(clock,id=0,ball=false)=>(ball?'hold_':'idle_')+phaseIndex(clock,2.4+(id%4)*.14,8,offset(id)*8);
export const engagePose=(clock,id=0)=>'engage_'+phaseIndex(clock,10+(id%3)*.9,8,offset(id)*8);
export const pocketPose=(clock,id=0)=>'pocket_'+phaseIndex(clock,4.3,8,offset(id)*8);
export const launchPose=(role,u)=>'launch_'+role+'_'+stageIndex(u,4);
export const brakePose=(u,ball=false)=>(ball?'brake_ball_':'brake_')+stageIndex(u,5);
export const walkingPose=(clock,id=0,ball=false,speed=2.2)=>(ball?'walk_ball_':'walk_')+phaseIndex(clock,Math.max(7,Math.min(13,speed*4.5)),12,offset(id)*12);
export const releasePose=(elapsed,window=.43)=>'passfollow_'+stageIndex(elapsed/window,6);
export const loadPose=(progress)=>'passload_'+stageIndex(progress,5);
export const securePose=(high,progress)=>'secure_'+(high?'high_':'chest_')+stageIndex(progress,5);
export const fluidBackPose=(clock,id=0)=>'backfluid_'+phaseIndex(clock,16,8,offset(id)*8);
export const fluidDropPose=(clock)=>'dropfluid_'+phaseIndex(clock,16,8);
export const unblockPose=(u)=>'unblock_'+stageIndex(u,5);
