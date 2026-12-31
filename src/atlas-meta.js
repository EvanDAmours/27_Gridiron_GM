import {inflateRaw} from './vendor/inflate.js';
// Compact storage only. Consumers retain the original frame objects in memory.
function integers(data){
 const bytes=atob(data),out=[];let value=0,shift=0;
 for(let i=0;i<bytes.length;i++){const b=bytes.charCodeAt(i);value|=(b&127)<<shift;if(b&128)shift+=7;else{out.push(value>>>0);value=shift=0}}
 return out;
}
export function expandAtlasMeta(meta){
 if(meta.deflate){const bytes=Uint8Array.from(atob(meta.deflate),c=>c.charCodeAt(0));meta=JSON.parse(inflateRaw(bytes,{to:'string'}));}
 if(meta.keyLayout){const n=meta.keyTails.length,refs=meta.keyLayout===2?integers(meta.keyData):meta.keyRefs;meta.keys=refs.map(i=>meta.keyBases[Math.floor(i/n)]+meta.keyTails[i%n]);delete meta.keyLayout;delete meta.keyBases;delete meta.keyTails;delete meta.keyRefs;delete meta.keyData}
 if(meta.descriptorEntries){meta.descriptors=Array(meta.keys.length).fill(null);for(const [i,d]of meta.descriptorEntries)meta.descriptors[i]=d;delete meta.descriptorEntries}
 if(meta.cellLayout===2){const values=integers(meta.cellData),prev=Array(7).fill(0),cells=[];for(let i=0;i<values.length;i+=7){const row=values.slice(i,i+7).map((n,j)=>prev[j]+=(n>>>1)^-(n&1));const [x,y,w,h,ox,oy,page]=row;cells.push({x,y,w,h,ox,oy,page})}meta.cells=cells;delete meta.cellData;delete meta.cellLayout}
 if(meta.cellLayout===1){meta.cells=meta.cells.map(([x,y,w,h,ox,oy,page])=>({x,y,w,h,ox,oy,page}));delete meta.cellLayout}
 return meta;
}
