// V10: fixed body-local front/back ink coordinates, never a screen-space stamp.
import {material} from './raster.js';
import {varsityBitmap} from './varsity.js';
export function jerseyMappedMaterial(base,appearance,uniform,{fieldNumbers='mapped',width=1,rig=null}={}){
 const torso={...base,tag:'torso'};
 // Cloth panel shades live in the jersey's 3D coordinates and stretch with
 // the articulated mesh. Broad clean folds, no random dithering or fake
 // cast shadows that turn with the camera.
 const shade=(gain,kind='jersey')=>({...torso,kind,c:torso.c.map(v=>Math.max(0,Math.min(255,Math.round(v*gain))))});
 const seam=shade(.82,'jersey-seam'),panel=shade(.92),fold=shade(.81),light=shade(1.08);
 const lean=rig?Math.max(0,Math.min(1,rig.up[1]*1.8)):0,arm=rig?rig.arms.map(a=>Math.max(0,Math.min(1,(a.hand[2]-a.shoulder[2]+.12)*3))):[0,0];
 const knit=shade(.974);
 const fabric=(x,z,sn,scale)=>{
  const ax=Math.abs(x)/width;
  // Armhole and side panel seam; the side panel is just slightly darker.
  if(ax>.17&&Math.abs(sn)<.64&&z>.16&&z<.41)return panel;
  if(ax>.14&&ax<.147&&Math.abs(sn)>.55&&z>.23&&z<.44)return seam;
  // Two short tension folds around tucked jersey hem, not a horizontal band.
  if(z>.101&&z<.173&&ax>.080&&ax<.16){
   const zz=.115+.21*(ax-.08);
   if(Math.abs(z-zz)<.010)return fold;
   if(Math.abs(z-zz-.013)<.007)return light;
  }
  // Pose-driven compression folds adjacent to the waist and armpit.
  const load=arm[x<0?0:1],tension=Math.max(lean,load);
  if(tension>.24&&Math.abs(sn)>.35&&ax>.085&&ax<.19){
   const z0=.205-.38*(ax-.09)+.035*load+.022*lean;
   if(Math.abs(z-z0)<.006+.004*tension)return fold;
   if(Math.abs(z-z0-.011)<.005)return light;
   if(load>.5&&z>.285&&z<.416&&Math.abs(z-(.345+.55*(ax-.12)))<.008)return panel;
  }
  // Short side-facing compression fold on the tucked back panel.
  if(sn<-.4&&z>.125&&z<.205&&ax>.065&&ax<.155){
   const zz=.142+.25*(ax-.065)+.014*load;
   if(Math.abs(z-zz)<.009)return fold;
   if(Math.abs(z-zz-.013)<.006)return light;
  }
  // Upper chest yoke only out towards the pads, no bulky chest decal.
  if(z>.412&&z<.424&&ax>.105&&Math.abs(sn)>.38)return panel;
  if(scale>=118&&z>.19&&z<.416&&Math.abs(sn)>.42&&((Math.floor(x*390)+Math.floor(z*410))%5===0))return knit;
  return torso;
 };
 if(fieldNumbers==='off')return {...torso,tex:fabric};
 const number=String(appearance.number),{width:w,height:h,mask}=varsityBitmap(appearance.number);
 const ink={...material(appearance.numberHex||uniform.number,'number'),tag:'torso-number'};
 const edge={...material(uniform.numberEdge||'#1b2838','number'),tag:'torso-number-edge'};
 // Actual chest/back block numerals: generous strokes and size at field scale.
 const size=appearance.cardPreview?.92:1;const printWidth=size*(number.length===2?.326:.179)*width;
 const sample=(x,z,sn,scale)=>{
  const printHeight=size*(sn>0?.215:.245),centerZ=sn>0?.312:.303;
  // Front +Y or back -Y only. Left/right edges never migrate onto the rib cage.
  if(Math.abs(sn)<.55||Math.abs(x)>printWidth*.5||Math.abs(z-centerZ)>printHeight*.5)return fabric(x,z,sn,scale);
  const horizontal=sn>0?x:-x;
  const u=(horizontal/printWidth+.5)*w,v=(.5-(z-centerZ)/printHeight)*h;
  const i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=w||j>=h)return fabric(x,z,sn,scale);
  if(mask[j*w+i])return ink;
  // Jersey-print border only, one ~1 mm texture unit. No screen-space outline.
  if(uniform.numberEdge && [[i-1,j],[i+1,j],[i,j-1],[i,j+1]].some(([a,b])=>a>=0&&b>=0&&a<w&&b<h&&mask[b*w+a]))return edge;
  return fabric(x,z,sn,scale);
 };
 return {...torso,tex:sample};
}
