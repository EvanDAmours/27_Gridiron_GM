// approach points from defender to carrier. All angles here are in screen space.
const wrap=h=>((h+540)%360+360)%360-180;
export const baseAngle=type=>({front:180,rear:0,sideleft:90,sideright:-90})[type];
export function tackleView(ct,fx){
 const type=fx<0&&ct.type.startsWith('side')?(ct.type==='sideleft'?'sideright':'sideleft'):ct.type;
 const drive=wrap(ct.approach*fx),axis=baseAngle(type);
 const direction=wrap(90*Math.round(drive/90));
 const rel=wrap(drive-ct.heading*fx);
 return {type,drive,angle:wrap(axis+Math.round(wrap(rel-axis)/15)*15),direction,carrier:wrap(direction-axis)};
}
export function projectContact([x,y],yaw,scale){
 const a=yaw*Math.PI/180;
 return [(x*Math.cos(a)+y*Math.sin(a))*scale,(y*Math.cos(a)-x*Math.sin(a))*Math.sin(13*Math.PI/180)*scale];
}
