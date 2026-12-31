import {positionPose} from './appearance.js';
export const CAPS=Object.freeze({
 speed:{id:'speed',width:.91,depth:.84,rise:.85,follow:.29},
 hybrid:{id:'hybrid',width:.96,depth:.90,rise:.93,follow:.31},
 power:{id:'power',width:1.00,depth:.94,rise:1.00,follow:.34}
});
export const SHELLS=Object.freeze({
 speed:{id:'speed',rx:.147,ry:.165,rz:.159,crown:.94,side:2.34,opening:1.08,rear:.22,temple:.93},
 pocket:{id:'pocket',rx:.151,ry:.169,rz:.164,crown:.95,side:2.33,opening:1.10,rear:.20,temple:.94},
 trench:{id:'trench',rx:.157,ry:.173,rz:.169,crown:.94,side:2.39,opening:1.13,rear:.17,temple:.94}
});
export const KNEES=Object.freeze({low:{id:'low',depth:.012},standard:{id:'standard',depth:.019}});
export function equipmentFor(position,appearance={}){
 const role=positionPose(position);
 const heavy=role==='ol'||role==='dl',skill=role==='wr'||role==='db';
 const cap=CAPS[appearance.padProfile]||CAPS[heavy?'power':skill?'speed':'hybrid'];
 const helmet=SHELLS[appearance.helmetProfile]||SHELLS[heavy?'trench':role==='qb'?'pocket':'speed'];
 const knee=KNEES[appearance.kneePadProfile]||KNEES[skill?'low':'standard'];
 return {cap,helmet,knee,cage:helmet.id==='trench'?'trench':helmet.id==='pocket'?'qb':'skill'};
}
