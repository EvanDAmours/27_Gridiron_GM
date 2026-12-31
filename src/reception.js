// Times relative to actual possession, shared by live play and the film room.
export const lengths={gather:.32,highpoint:.48,challenge:.39};
export function catchFrame(cat,t){
 const beats={present:[-.085],gather:[.06,.13,.196,.266],highpoint:[.076,.15,.234,.315,.413],challenge:[.093,.208,.302]};
 return beats[cat].reduce((k,at)=>k+(t>=at),0);
}
export function nearby(S,winner,other){
 return !!(winner&&other&&winner.side!==other.side&&Math.hypot(winner.x-other.x,winner.y-other.y)<=2.75);
}
// A short, bounded separation keeps two silhouettes readable if the
// simulation resolves both players at the same spot.
export function contestOffset(winner,other,heading,age,man){
 const dir=heading<0?-1:1,u=Math.min(1,Math.max(0,age/lengths.challenge));
 const weight=(1-u*u)*(1-u*u);
 return [Math.max(-1.4,Math.min(1.4,dir*1.86*man-(other.x-winner.x)))*weight,
 Math.max(-.85,Math.min(.85,-.22*man-(other.y-winner.y)))*weight];
}
