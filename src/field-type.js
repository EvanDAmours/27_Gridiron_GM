// 6 by 9 varsity figures. Rows are masks, shared by both camera projections.
const glyphs=[
 [30,63,51,51,51,51,51,63,30],
 [12,28,60,12,12,12,12,63,63],
 [30,63,51,3,14,28,48,63,63],
 [62,63,3,3,30,3,3,63,62],
 [6,14,30,54,54,63,63,6,6],
 [63,63,48,62,63,3,51,63,30]
];
export const ink='#f2f1dc';
export function yardRuns(value){
 const runs=[];
 for(const [i,c] of [...String(value)].entries())glyphs[+c].forEach((mask,r)=>{
  for(let x=0;x<6;){
   if(!(mask&(32>>x))){x++;continue}
   const start=x++;
   while(x<6&&(mask&(32>>x)))x++;
   runs.push([i*7+start,r,x-start]);
  }
 });
 return runs;
}
export const figures=new Map([10,20,30,40,50].map(v=>[v,yardRuns(v)]));
export const arrow=[1,2,3,2,1];
