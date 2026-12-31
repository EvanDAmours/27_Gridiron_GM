import {buildWeatherPixels} from './weather44.js';
self.onmessage=({data:{kind}})=>{
 if(!['lightSnow','heavySnow','lightRain','heavyRain'].includes(kind))return;
 const data=buildWeatherPixels(kind);self.postMessage({buffer:data.buffer},[data.buffer]);
};
