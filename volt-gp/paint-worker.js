'use strict';
// Dedicated renderer for machines that cannot create a WebGL context.
self.document={createElement:()=>new OffscreenCanvas(1,1)};
importScripts('three.min.js','race.js?v=14','art.js?v=14','car.js?v=14','world.js?v=14','fallback.js?v=14');
self.onmessage=({data})=>{
 const {id,angle,width,key}=data;
 const bitmap=carSprite(id,Math.PI+.94-angle,true,width,data.parts).transferToImageBitmap();
 self.postMessage({key,bitmap},[bitmap])
}
