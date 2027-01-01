'use strict';
// Dedicated renderer for machines that cannot create a WebGL context.
self.document={createElement:()=>new OffscreenCanvas(1,1)};
importScripts('three.min.js','race.js?v=12','art.js?v=12','car.js?v=11','world.js?v=12','fallback.js?v=12');
self.onmessage=({data})=>{
 const {id,angle,width,key}=data;
 const bitmap=carSprite(id,Math.PI+.94-angle,true,width).transferToImageBitmap();
 self.postMessage({key,bitmap},[bitmap])
}
