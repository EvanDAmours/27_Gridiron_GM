// All raster work is completed offline. Live drawing reads cached match atlases.
const native={width:144,height:136,anchorX:72,anchorY:108,scale:44};
const banks=new Map();let active='';
const frameKey=(name,near,dir,slot=0)=>[name.replace(/_l$/,''),+near,dir<0?-1:1,slot].join('|');
const isBench=n=>/^(stand_helmet|cheer_|sit_)/.test(n);
const slotFor=(name,x)=>Math.max(0,Math.min(name.startsWith('sit_')?5:8,Math.round((x-(name.startsWith('sit_')?37:35.2))/(name.startsWith('sit_')?5.2:3.6))));
async function load(key){
 const walk=key.startsWith('walk/'),path=(import.meta.env?.BASE_URL??"/")+"qa/"+(key==='chain'?'chain':(walk?'':'people/')+key);
 const res=key==="chain"?{ok:true,json:()=>({width:384,height:450,cells:{}})}:walk?{ok:true,json:()=>({width:384,height:360,cells:{}})}:await fetch(path+'.json?v=30');if(!res.ok)throw Error('Sideline people unavailable '+key);
 const meta=await res.json(),atlas=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error(path));im.src=path+'.webp?v=30'});
 return {meta,atlas};
}
export async function loadScenePeople(match){
 const key=JSON.stringify(match);if(key===active)return;
 const ids=['chain','common',...new Set(match.map(({team,kit})=>team+'-'+kit))];
 const home=match.find(t=>t.kit==="home");
 if(home)ids.push('walk/'+home.team,'walk/away','walk/water','walk/ref');
 const loaded=await Promise.all(ids.map(async id=>[id,banks.get(id)||await load(id)]));
 banks.clear();for(const [id,bank] of loaded)banks.set(id,bank);active=key;
}
export function drawScenePerson(ctx,cam,team,away,name,x,y,face=1,scale=1){
 const near=y>0,dir=(face||1)*(cam.fx||1)*(name.endsWith('_l')?-1:1),slot=isBench(name)?slotFor(name,x):0;
 const walking=/^(coach|water|ref|chain)_step_(\d+)$/.exec(name);
 if(walking){
  const sheet=banks.get(walking[1]==='chain'?'chain':'walk/'+(walking[1]==='coach'?(away?'away':team.ab):walking[1]));
  if(!sheet)return false;
  const i=Number(walking[2])+(dir<0?(walking[1]==='chain'?13:12):0),sc=3.3*(cam.man||1)*cam.s*scale/(1.76*44),[px,py]=cam.toScreen(x,y);
  ctx.drawImage(sheet.atlas,i%6*64,Math.floor(i/6)*90,64,90,px-32*sc,py-82*sc,64*sc,90*sc);
  return true;
 }
 const id=team?.ab?team.ab+'-'+(away?'away':'home'):'common';
 const key=frameKey(name,near,dir,slot),bank=banks.get(id)?.meta.cells[key]?banks.get(id):banks.get('common'),c=bank?.meta.cells[key];if(!c)return false;
 const sc=(3.3*(cam.man||1)*cam.s)/(1.76*native.scale)*scale,[sx,sy]=cam.toScreen(x,y);
 ctx.drawImage(bank.atlas,c.x,c.y,c.w,c.h,Math.round(sx+(c.ox-native.anchorX)*sc),Math.round(sy+(c.oy-native.anchorY)*sc),Math.round(c.w*sc),Math.round(c.h*sc));
 return true;
}

export const scenePeopleMetrics=()=>({sceneAtlasCount:banks.size,sceneDecodedMiB:+([...banks.values()].reduce((n,b)=>n+b.meta.width*b.meta.height*4,0)/1048576).toFixed(2)});
