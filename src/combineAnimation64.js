// V55 adapter. Same public combine API and drill timing, articulated field rig.
export * from './combineAnimationLegacy55.js';
import * as old from './combineAnimationLegacy55.js';
import {prepareCombine55,drawJoint55,jointGrip55,drawJointBench55} from './combineMotion64.js';
export {disposeCombine55,combineStatus55,prewarmCombine56} from './combineMotion64.js';
export function createCombineRig(sprite,config={}){return prepareCombine55({config},config)}
export function drawCombineAthlete(c,me,x,y,kind='stand',phase=0,options={}){return drawJoint55(c,me,x,y,kind,phase,options)}
export function getCombineCatchGrip(me,x,y,options={}){return jointGrip55(me,x,y,options)}
export function drawBenchAthlete(c,me,lift=0,strain=0){drawJointBench55(c,me,lift)}
export function drawQuarterbackBall(c,me,x,y,progress=null,target=null,dir=1,scale=1/3){
 const q=progress==null?0:Math.max(0,Math.min(1,progress)),hands=drawJoint55({save(){},restore(){},beginPath(){},ellipse(){},fill(){},drawImage(){}},me,x,y,'throw',0,{dir,amount:Math.min(q,.48),scale});
 if(!hands)return;
 const from=hands.leftHand;if(progress==null||q<.48){old.drawFootball(c,from.x,from.y,-.4,.76);return from}
 if(target&&q<=.92)return old.drawPassFlight(c,from,target,Math.min(1,(q-.48)/.44));return from;
}
