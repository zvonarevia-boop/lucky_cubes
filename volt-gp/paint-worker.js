'use strict';
// Dedicated renderer for machines that cannot create a WebGL context.
self.document={createElement:()=>new OffscreenCanvas(1,1)};
importScripts('three.min.js','race.js?v=16','art.js?v=16','car.js?v=16','world.js?v=16','fallback.js?v=16');
self.onmessage=({data})=>{
 const {id,angle,width,key}=data;
 if(data.motor){
   if(typeof enginePortrait==='undefined')importScripts('workshop.js?v=16');
   const bitmap=partPortrait(data.part||'motor',id,data.level,angle,width,data.parts||{}).transferToImageBitmap();
   self.postMessage({request:data.request,bitmap},[bitmap]);return
 }
 const pic=carSprite(id,Math.PI+.94-angle,true,width,data.parts);
 const bitmap=pic.transferToImageBitmap(),layer=filmLayers.get(pic)?.transferToImageBitmap();
 self.postMessage({key,bitmap,layer},layer?[bitmap,layer]:[bitmap])
}
