import {renderDescriptor} from './v26/fullEngine.js';
self.onmessage=({data:{key,d}})=>{try{const f=renderDescriptor(d);self.postMessage({key,width:f.width,height:f.height,data:f.data.buffer},[f.data.buffer])}catch(e){self.postMessage({key,error:String(e),stack:e.stack})}};
