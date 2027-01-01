'use strict';
// Dedicated renderer for machines that cannot create a WebGL context.
self.document={createElement:()=>new OffscreenCanvas(1,1)};
importScripts('three.min.js','race.js?v=15','art.js?v=15','car.js?v=15','world.js?v=15','fallback.js?v=15');
self.onmessage=({data})=>{
 const {id,angle,width,key}=data;
 if(data.motor){
   if(typeof enginePortrait==='undefined')importScripts('workshop.js?v=15');
   const bitmap=enginePortrait(id,data.level,angle,width).transferToImageBitmap();
   self.postMessage({request:data.request,bitmap},[bitmap]);return
 }
 const bitmap=carSprite(id,Math.PI+.94-angle,true,width,data.parts).transferToImageBitmap();
 self.postMessage({key,bitmap},[bitmap])
}
