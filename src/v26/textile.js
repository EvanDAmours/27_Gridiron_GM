// Body-attached cloth shading. Small woven details are sampled only on close
// views: field-scale pixels stay clean, with no temporal screen-space noise.
const shade=(m,g,kind=m.kind)=>({...m,kind,c:m.c.map(x=>Math.max(0,Math.min(255,Math.round(x*g))))});
export function pantsFabric(base){
 const plain=base, crease=shade(base,.88),light=shade(base,1.035),panel=shade(base,.95),seam=shade(base,.93,'pants');
 return {...base,tex:(cx,sn,t,scale)=>{
  if(t<0){if(t<-.20&&Math.abs(sn)>.45)return panel;return plain}
  // Integrated thigh pad panel: stitched outer perimeter around the shaped
  // foam insert; the knee is a different smaller sleeve.
  const e=(cx/.45)**2+((t-.48)/.245)**2;
  if(sn>.58&&t>.19&&t<.74&&e>.84&&e<1.04&&Math.abs(cx)>.30&&t>.29&&t<.65&&scale>=70)return seam;
  if(sn>.55&&t>.22&&t<.70&&e<.82)return light;
  if(t>.69&&t<.85&&sn>.42&&Math.abs(t-(.78+.06*cx))<.019)return crease;
  if(t<.20&&t>.04&&sn<-.4&&Math.abs(t-(.11+.05*cx))<.017)return panel;
  if(t>.83&&t<1.105&&sn<.40&&Math.abs(t-(.91+.037*cx))<.025)return crease;
  if(t>.85&&t<1.07&&sn>.50&&Math.abs(cx)>.28&&Math.abs(cx)<.49)return panel;
  return plain;
 }};
}
