'use strict';
// WebGL-free renderer. Rasterize the same car meshes to reusable sprites with
// a depth buffer and interpolated vertex lighting, then project the circuit.
// Interpolate two cached coat samples. Keep glass, decals, wheels and
// transparent pixels out of the second layer, even on CPU-only devices.
const filmLayers=new WeakMap();
function paintLayer(c,img,t,x,y,w,h){
 const overlay=filmLayers.get(img);if(!overlay)return;
 c.save();c.globalAlpha*=.5+.5*Math.sin(t*.83);c.drawImage(overlay,x,y,w,h);c.restore()
}
function carSprite(id,angle,front,width,parts={},ports=null,contact=null){
 const car=makeCar(...tuned(id,parts).slice(1,4),id%3,width<300,id,width>=1900&&globalThis.navigator?.deviceMemory>=8?8:4,parts);
 const camera=new T.PerspectiveCamera(front?27:38,1,.05,30);
 const radius=front?8:6.25;
 camera.position.set(Math.sin(angle)*radius,front?2.02:2.3,Math.cos(angle)*radius);
 camera.lookAt(0,.52,0);
 return rasterModel(car,camera,width,ports,contact)
}
function rasterModel(car,camera,width,ports=null,contact=null,retain=false){
 camera.updateMatrixWorld();car.updateMatrixWorld();
 let flip=false;
 const pts=[],light=new T.Vector3(-.2,.9,.42).normalize(),eye=camera.position.clone().normalize(),half=eye.clone().add(light).normalize();
 let u=2,v=2,x=-2,y=-2;
 car.traverse(o=>{
   if(!o.isMesh)return;
   const {position,normal,uv}=o.geometry.attributes,m=o.material,arr=[],base=m.color.clone().convertLinearToSRGB();
   for(let j=0;j<position.count;j++){
     const p=new T.Vector3().fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld);
     const n=new T.Vector3().fromBufferAttribute(normal,j).transformDirection(o.matrixWorld);
     const dx=camera.position.x-p.x,dy=camera.position.y-p.y,dz=camera.position.z-p.z;
     const inv=1/Math.sqrt(dx*dx+dy*dy+dz*dz);
     const facing=Math.abs(n.x*dx+n.y*dy+n.z*dz)*inv;
     const gloss=Math.pow(Math.max(0,n.dot(half)),18/m.roughness)*.81;
     const rim=(1-facing)**4*(1-m.roughness);
     // Bake the reflection of the sky, pit roof, strip lights and dark
     // tarmac into the cached sprite when hardware shading is unavailable.
     const reflect=2*facing*n.y-dy*inv,polish=m.clearcoat||m.metalness;
     const soft=.5+.5*clamp(reflect*2.7,-1,1);
     const roof=clamp(1-Math.abs(reflect-.54-.027*p.z)/.158,0,1);
     const band=clamp(1-Math.abs(reflect-.116)/.062,0,1);
     const line=clamp(1-Math.abs(reflect+.31)/.054,0,1);
     const env=polish*(.085*soft+roof*roof*.335+band*.222+line*.11);
     const ao=clamp(.65+.9*p.y,.61,1);
     const dim=m.userData.neon?1.32:(.41+.515*Math.max(n.dot(light),0)+n.y*.23+.107*soft)*ao;
     const bright=m.userData.neon?.108:(gloss+rim*.36+env+(n.y>.65?.053:0))*ao;
     let rgb=base,other;
     if(m.userData.film){
       const ph=p.z*1.41+p.x*.43+(1-facing)*1.78+.48*(n.x*camera.matrixWorld.elements[0]+n.z*camera.matrixWorld.elements[2]);
       const [r,g,b]=coatPalette(m.userData.film,ph-.48,base);
       rgb={r,g,b};other=coatPalette(m.userData.film,ph+.57,base);flip=true
     }
     p.project(camera);u=Math.min(p.x,u);v=Math.min(-p.y,v);x=Math.max(p.x,x);y=Math.max(-p.y,y);
     arr.push([p.x,-p.y,p.z,(rgb.r*dim+bright*.949)*255,(rgb.g*dim+bright)*255,(rgb.b*dim+bright*1.065)*255,uv?.getX(j),uv?.getY(j)])
     if(other)arr[arr.length-1].push((other[0]*dim+bright*.949)*255,(other[1]*dim+bright)*255,(other[2]*dim+bright*1.065)*255)
   }
   pts.push({arr,idx:o.geometry.index.array,map:m.map?.image})
 });
 const scale=(width-2)/(x-u),h=Math.ceil((y-v)*scale)+2,c=canvas(width,h),im=c.createImageData(width,h);
 if(ports)for(const pt of car.userData.outlets){
   const pv=new T.Vector3(...pt).project(camera);
   ports.push([((pv.x-u)*scale+1)/width,((-pv.y-v)*scale+1)/h])
 }
 if(contact){
   // Keep the road contact of each tyre in the same crop as the sprite.
   const w=384,shadow=canvas(w,w),px=w/1.44;
   shadow.translate(w*.5,w*.5);shadow.scale(px,px);
   const tyres=car.userData.wheels.map(({position:p})=>{
     const q=new T.Vector3(p.x,0,p.z).project(camera);
     return [((q.x-u)*scale+1)/width-.5,((-q.y-v)*scale+1-h)/width]
   });
   const front=tyres[0][1],rear=tyres[2][1];
   const shade=(a,b,rx,ry,color)=>{
     shadow.save();shadow.translate(a,b);shadow.scale(rx,ry);
     glow(shadow,0,0,1,color);shadow.restore()
   };
   for(let j=0;j<=4;j++){
     shade(0,mix(front,rear,j/4),.39+j*.048,.16,'#02050ad9')
   }
   for(const [a,b] of tyres){
     const k=Math.abs(a)/Math.abs(tyres[2][0]);
     shade(a,b,.205*k,.083*k,'#010308eb');
     shade(a,b,.146*k,.04*k,'#010207ff')
   }
   contact.image=shadow.canvas;contact.rear=rear
 }
 const z=new Float32Array(width*h).fill(10),data=im.data;
 const alt=flip?c.createImageData(width,h):null;
 const pixels=retain?(car.userData.turnPixels??=new Map()):new Map();
 for(const {arr,idx,map} of pts){
   if(map&&!pixels.has(map)){
     pixels.set(map,map.getContext('2d').getImageData(0,0,map.width,map.height).data)
   }
   const tex=pixels.get(map);
   for(const a of arr){a[0]=(a[0]-u)*scale+1;a[1]=(a[1]-v)*scale+1}
   for(let j=0;j<idx.length;j+=3){
     const a=arr[idx[j]],b=arr[idx[j+1]],d=arr[idx[j+2]];
     const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-a[0],ey=d[1]-a[1],det=dx*ey-dy*ex;
     if(det>=0)continue;
     const mx=Math.max(a[0],b[0],d[0]),my=Math.max(a[1],b[1],d[1]);
     for(let yi=Math.ceil(Math.min(a[1],b[1],d[1]));yi<=my;yi++)for(let xi=Math.ceil(Math.min(a[0],b[0],d[0]));xi<=mx;xi++){
       const i=yi*width+xi,t=((xi-a[0])*ey-(yi-a[1])*ex)/det,f=((yi-a[1])*dx-(xi-a[0])*dy)/det,g=1-t-f;
       if(t<0||f<0||g<0)continue;
       const dep=g*a[2]+t*b[2]+f*d[2];if(z[i]<=dep)continue;
       const ti=tex?4*(Math.floor((g*a[6]+t*b[6]+f*d[6])*map.width)+map.width*Math.floor((1-g*a[7]-t*b[7]-f*d[7])*map.height)):0;
       if(tex&&tex[ti+3]<120)continue;
       z[i]=dep;
       for(let k=0;k<3;k++)data[i*4+k]=tex?tex[ti+k]:a[k+3]*g+t*b[k+3]+f*d[k+3];
       if(alt){
         if(a.length>8)for(let k=0;k<3;k++)alt.data[i*4+k]=a[k+8]*g+t*b[k+8]+f*d[k+8];
         alt.data[i*4+3]=a.length>8?255:0
       }
       data[i*4+3]=255
     }
   }
 }
 if(alt){
   const b=canvas(width,h);b.putImageData(alt,0,0);
   filmLayers.set(c.canvas,b.canvas)
 }
 c.putImageData(im,0,0);if(retain)return c.canvas;free(car);
 for(const map of pixels.keys())map.width=map.height=1;
 return c.canvas
}
// Cache a broken reflection below the rear axle for wet circuits on Canvas.
function roadReflection(img){
 const w=384,h=Math.ceil(w*img.height/img.width),c=canvas(w,h),rand=randomSource(359);
 c.scale(1,-1);
 for(let row=0;row<h;row+=2){
   c.globalAlpha=(.46+rand()*.45)*Math.max(0,1-row/(w*.48));
   const offset=(rand()-.5)*(2+row*.16);
   const k=img.height/h;
   c.drawImage(img,0,(h-row-2)*k,img.width,2*k,offset,-row-2,w,2)
 }
 return c.canvas
}
// The fallback also uses the exact projected outlets of each rasterized model.
function liteGlow(c,x,y,width,parts,garage=false,angle=0){
 if(!parts?.led)return;
 const color=trimLight(parts);
 c.save();c.translate(x,y);
 if(garage){c.rotate(-.16*Math.sin(.94-angle));c.scale(width*(.51+.08*Math.abs(Math.sin(.94-angle))),width*.11)}
 else c.scale(width*.82,width*.215);
 c.globalCompositeOperation='lighter';
 glow(c,0,0,1.07,color+'8e');glow(c,0,0,.76,color+'73');
 for(const d of [-1,1])glow(c,d*.437,0,.36,color+'61');
 c.restore()
}
let plumeStamp;
function drawExhaust(c,ports,x,y,w,h,driver,time){
 if(!ports||!driver||time<=0)return;
 if(driver.boosting){
   if(driver.smokeStop==null||time-driver.smokeStop>.12)driver.smokeStart=time-.029;
   driver.smokeStop=time
 }
 const age=time-driver.smokeStop;
 if(!(age>=0&&age<.48))return;
 if(!plumeStamp){
   const b=canvas(112,112);const rnd=randomSource(888);
   for(let i=0;i<16;i++){
     const a=rnd()*tau,r=rnd()*29;
     glow(b,56+r*Math.cos(a),56+r*Math.sin(a),20+rnd()*14,i%3?'#edf5ffab':'#758aa6a6')
   }
   plumeStamp=b.canvas
 }
 c.save();
 const n=w>180?44:16;
 for(let j=0;j<n;j++){
   const k=wrap(j*.61803+time*2.08,1);
   if(k<age*2.08||k>(time-driver.smokeStart)*2.08)continue;
   const [u,v]=ports[j%ports.length],a=x+u*w+(Math.sign(u-.5)*(.21+.106*Math.sin(j*23))+Math.sin(j*6.92+k*6)*.071)*w*k;
   const b=y+v*h+w*k*(.132+Math.min(.163,driver.v*.0016)+Math.sin(j*72+k*2)*.091);
   const size=w*(.072+k*(.272+.177*Math.cos(j*2.46)**2));
   c.globalAlpha=.81*(1-k)**1.37;c.drawImage(plumeStamp,a-size*.5,b-size*.5,size,size)
 }
 c.globalAlpha=clamp(1-age*14,0,1);
 for(const [u,v] of ports){
   glow(c,x+u*w,y+v*h,w*.086,'#089ffffe');
   glow(c,x+u*w,y+v*h,w*.04,'#e7fffffc')
 }
 c.restore()
}
class LiteView {
 constructor(el){globalThis.voltMaxSize=4096;this.el=el;this.c=el.getContext('2d',{alpha:false,desynchronized:true});this.scenery=new Map();this.quality=1;this.sprites={};this.road=asphalt();this.catalog=new Map();
   const mip=canvas(1024,1024);mip.drawImage(this.road,0,0,1024,1024);this.mip=mip.canvas;
   if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined')try{
     const worker=this.worker=new Worker('paint-worker.js?v=22'+(globalThis.portEdition?'&edition=1':''));
     worker.onerror=()=>{worker.terminate();this.busy=this.worker=null;if(this.preview)this.menu(this.preview.angle,true)};
     worker.onmessage=({data:{key,bitmap,layer}})=>{
       if(layer)filmLayers.set(bitmap,layer);
       this.busy=null;
       this.remember(key,bitmap);
       const goal=this.preview;
       if(goal?.key===key)this.menu(goal.angle,true);
       else if(goal?.angle&&key.startsWith(visualKey(goal.id,goal.parts)+'/'+goal.width+'/')){
         // Display each completed angle during a continuous drag, without
         // ever applying an old finish or a car from the previous tab.
         const saved=this.worker;this.worker=null;
         try{this.menu(Number(key.slice(key.lastIndexOf('/')+1)),true,bitmap)}
         finally{this.worker=saved;this.preview=goal}
       }
       this.nextPreview()
     }
   }catch{}
   for(const name of ['road','mip'])this.upload(this,name)
 }
 upload(cache,key){
   const src=cache[key];
   if(typeof createImageBitmap==='function'&&src?.getContext)
     createImageBitmap(src).then(pic=>{if(cache[key]===src){if(filmLayers.has(src))filmLayers.set(pic,filmLayers.get(src));cache[key]=pic;}else pic.close()}).catch(()=>{})
 }
 remember(key,pic){
   this.catalog.set(key,pic);
   while(this.catalog.size>8){
     const old=this.catalog.keys().next().value;
     if(this.catalog.get(old)!==this.poster){filmLayers.get(this.catalog.get(old))?.close?.();this.catalog.get(old).close?.()}
     this.catalog.delete(old)
   }
 }
 nextPreview(){
   if(!this.worker||this.busy||!this.preview)return;
   const data=this.preview;
   if(!this.catalog.has(data.key)){this.busy=data.key;this.worker.postMessage(data)}
   else if(!data.angle&&data.id===8&&typeof shopCar==='function'){
     const id=shopCar(),parts=partsFor(id),key=visualKey(id,parts)+'/'+data.width+'/0.000';
     if(!this.catalog.has(key)){this.busy=key;this.worker.postMessage({...data,id,key,parts})}
   }
 }
 load(i,id,parts={}){
   this.hasFilm=finishes.indexOf(parts.finish)>0;
   this.parts=parts;
   if(i!==this.index){this.tr=circuits[i];this.index=i;
     const ready=this.scenery.get(i);
     if(ready){Object.assign(this,ready);this.id=id;return}
     const small=globalThis.navigator?.deviceMemory<=4;
     this.sky=panorama(i,false,small?4096:8192);
     this.tree=treePortrait(this.tr,0);
     this.secondTree=treePortrait(this.tr,1);
     this.forest=forestMap(this.tr);
     this.ad=branding();
     this.blocks=standSites(this.tr).map(s=>{
       const side=s<110?-1:1,mid=this.tr.at(s,side*22),rows=Array.from({length:9},()=>[]);
       for(const f of standFans(this.tr,s)){
         f.kit='#'+f.color.toString(16).padStart(6,'0');f.face='#'+f.skin.toString(16).padStart(6,'0');
         rows[f.row].push(f)
       }
       return {mid,side,rows}
     });
     const pack={forest:this.forest,sky:this.sky,tree:this.tree,secondTree:this.secondTree,ad:this.ad,blocks:this.blocks};
     this.scenery.set(i,pack);if(this.scenery.size>(small?1:2)){
       const oldest=this.scenery.keys().next().value;
       for(const key of ['sky','tree','secondTree','ad'])this.scenery.get(oldest)[key].close?.();
       this.scenery.delete(oldest)
     }
     if(typeof createImageBitmap==='function')for(const k of ['sky','tree','secondTree','ad']){
       const original=this[k];
       createImageBitmap(original).then(pic=>{if(this[k]===original)this[k]=pic;if(this.scenery.has(i))pack[k]=pic;else pic.close()}).catch(()=>{})
     }
   }
   this.id=id
 }
 size(race=false){
  const k=renderScale(race,this.quality);
  this.lastS=null;this.w=Math.round(innerWidth*k);this.h=Math.round(innerHeight*k);
  if(this.el.width!==this.w||this.el.height!==this.h){this.el.width=this.w;this.el.height=this.h;this.paintKey=''}
 }
 grid(r){
   this.preview=null;this.paintKey='';this.paddock=null;this.backKey='';this.quality=1;this.size(true);this.lastS=null;
   this.spriteLooks??={};this.outlets??={};this.contacts??={};
   for(const car of [r,...r.bots]){
     const hero=car===r,parts=hero?this.parts:car.style||{};
     const id=hero?'hero':car.id,look=visualKey(car.id,parts);
     if(this.spriteLooks[id]!==look){
       this.sprites[id]?.close?.();this.spriteLooks[id]=look;
       this.sprites[id]=carSprite(car.id,0,false,hero?1400:288,parts,this.outlets[id]=[],this.contacts[id]={});
       this.upload(this.sprites,id)
     }
   }
 }
 backdrop(theta,hi){
   const {w,h,c,sky}=this;
   const unit=Math.max(w/1970,h/1140);
   const zoom=sky.width/3072,area=w*zoom/(unit*2),horizon=sky.height*832/1024;
   const src=wrap(1550*zoom-theta*sky.width/tau-area/2,sky.width),sy=hi*zoom/(unit*2);
   const chunk=Math.min(area,sky.width-src),dw=Math.ceil(chunk*unit*2/zoom);
   c.drawImage(sky,src,horizon-sy,chunk,sy,0,0,dw,hi+1);
   if(dw<w)c.drawImage(sky,0,horizon-sy,area-chunk,sy,dw,0,w-dw,hi+1)
 }
 menu(angle=0,force=false,frame=null){
   this.size();let {w,h,c}=this;
   angle=signed(angle);
   const width=angle?Math.min(1152,Math.round(w*.71)):Math.min(2640,Math.max(1664,Math.round(w*.72)));
   const key=visualKey(this.id,this.parts)+'/'+width+'/'+angle.toFixed(3);
   this.preview={key,id:this.id,angle,width,parts:this.parts};
   const stamp=key+'/'+this.index+'/'+w+'/'+h;
   if(!force&&this.paintKey===stamp)return;
   let pic=frame||this.catalog.get(key);
   if(!pic&&this.worker&&this.poster){
     this.nextPreview();
     if(this.posterLook!==visualKey(this.id,this.parts)){
       this.paintKey='';
       if(this.paddock)c.drawImage(this.paddock,0,0,w,h);
       else c.clearRect(0,0,w,h)
     }
     return
   }
   if(!pic){pic=carSprite(this.id,Math.PI+.94-angle,true,width,this.parts);this.remember(key,pic)}
   this.poster=pic;this.posterLook=visualKey(this.id,this.parts);this.paintKey=stamp;
   const port=w<h,hh=h*(port?.5:.414);
   // The environment is invariant under turntable rotation.
   if(this.backKey!==this.index+'/'+w+'/'+h){
   this.backKey=this.index+'/'+w+'/'+h;
   const c=canvas(w,h);this.paddock=c.canvas;this.uploadPending=true;
   const ctx=this.c;this.c=c;
   this.backdrop(-1,hh);this.c=ctx;
   c.fillStyle=this.tr.green;c.fillRect(0,hh,w,h);
   const rand=randomSource(this.tr.id+324);
   for(let row=0;row<2;row++){
     for(let i=-1;i<27;i++){
       const y=h*(.086+rand()*.097+row*.046),x=(i+rand()*.62)*w/23;
       c.drawImage(i%2?this.tree:this.secondTree,x-y*.33,hh-y,y*(.66+rand()*.14),y)
     }
     if(!row){
       c.fillStyle=grad(c,0,hh-h*.22,0,hh,this.tr.haze+'00',this.tr.haze+'83');
       c.fillRect(0,hh-h*.22,w,h*.22)
     }
   }
   for(let i=-1;i<6;i++)c.drawImage(this.ad,i*h*.57,hh-h*.055,h*.57,h*.072);
   c.drawImage(this.road,0,hh+h*.025,w,h*.85);
   polygon(c,[0,hh+h*.02,w,hh+h*.02,w,hh+h*.04,0,hh+h*.17],'#fff');
   for(let i=0;i<15;i++)polygon(c,[w*i/15,hh+h*.023,w*(i+1)/15,hh+h*.023,w*(i+1)/15,hh+h*(.15-.12*(i+1)/15),w*i/15,hh+h*(.15-.12*i/15)],i%2?'#ee3040':'#fafafa');
   c.fillStyle=grad(c,0,hh,0,h,'#10151d22','#ffffff1a','#05081274');c.fillRect(0,hh,w,h);
   }
   if(this.uploadPending){this.uploadPending=false;this.upload(this,'paddock')}
   c.drawImage(this.paddock,0,0);
   const sprite=this.poster;
   const bw=Math.min(w*(port?.91:.58),h*1.17),bh=bw*sprite.height/sprite.width,cx=port?w*.5:w*.66,cy=port?h*.56:h*.535;
   c.save();c.translate(cx,cy+bh*.31);c.rotate(-.16);c.scale(1,.16);glow(c,0,0,bw*.63,'#000000fc');glow(c,0,0,bw*.53,'#000000ff');c.restore();
   liteGlow(c,cx,cy+bh*.333,bw,this.parts,true,angle);
   c.drawImage(sprite,cx-bw*.5,cy-bh*.5,bw,bh);
   paintLayer(c,sprite,(this.lastFilm||0)*.001,cx-bw*.5,cy-bh*.5,bw,bh);this.nextPreview()
 }
 // Same world coordinates as WebGL. Only visible rows and local precipitation
 // are projected on devices without a GPU context.
 drawRival(c,o,p,circuit=false){
   const b=p[2]*2.33,slip=o.remote?0:(o.drift||0);
   c.save();c.translate(p[0],p[1]);
   if(circuit){
     const d=1.44*b,dy=d*.64*this.sprites[o.id].width/this.sprites[o.id].height;
     c.drawImage(this.contacts[o.id].image,-d*.5,b*.08-dy*.5,d,dy)
   }else{
     c.fillStyle='#111827a0';c.beginPath();c.ellipse(0,b*.03,b*.55,b*.11,0,0,tau);c.fill()
   }
   c.transform(1,0,-slip*.78,1,0,0);
   liteGlow(c,0,b*.043,b,o.style);
   c.drawImage(this.sprites[o.id],-b*.5,-b*.56,b,b*.64);
   paintLayer(c,this.sprites[o.id],this.nosTime,-b*.5,-b*.56,b,b*.64);
   if(o.boosting||this.nosTime-o.source?.smokeStop<.48)drawExhaust(c,this.outlets?.[o.id],-b*.5,-b*.56,b,b*.64,o.source||o,this.nosTime)
   if(o.brake)glow(c,0,-b*.123,b*.092,'#ff2a17dd');
   if(Math.abs(slip)>.075){
     c.globalAlpha=clamp(Math.abs(slip)*2.1,0,.62);
     for(const side of [-1,1])glow(c,(side*.38-slip*.46)*b,-b*.044,b*.23,'#d7e3edaf')
   }
   c.restore()
 }
 drawStand(c,a,point,farZ,t){
   const {w,h,tr}=this;
   for(const block of this.blocks.slice().sort((i,j)=>(j.mid.x-i.mid.x)*a.rz-(j.mid.z-i.mid.z)*a.rx)){
     const x=block.mid.x-a.x,z=block.mid.z-a.z,dep=x*a.rz-z*a.rx;
     if(dep>farZ+22||dep<-23||Math.abs(x*a.rx+z*a.rz)>(dep+23)*w/(1.82*h)+24)continue;
     const at=(d,k,y)=>point(block.mid.x+block.mid.rx*d+block.mid.rz*k,block.mid.z+block.mid.rz*d-block.mid.rx*k,y);
     const quad=(p,q,u,v,col)=>{if(p&&q&&u&&v)polygon(c,[p[0],p[1],q[0],q[1],u[0],u[1],v[0],v[1]],col)};
     for(let j=8;j>=0;j--){
       const d=(j-4)*block.side*1.32,y=2.48+j*.747;
       quad(at(d,-18.45,0),at(d,18.45,0),at(d,18.45,y),at(d,-18.45,y),'#293649');
       quad(at(d,-18.45,y-.12),at(d,18.45,y-.12),at(d,18.45,y),at(d,-18.45,y),'#718093');
       for(const f of block.rows[j]){
         const p=point(f.x,f.z,f.y);if(!p||p[0]<-p[2]||p[0]>w+p[2]||p[2]>h*.25)continue;
         const k=p[2]*f.scale,phase=t*f.rate+f.phase,up=Math.max(0,Math.sin(phase)),arms=Math.sin(phase+.35)*.5+.5;
         const x=p[0]+Math.sin(.63*phase)*k*.056,y=p[1]-k*up*f.jump;
         if(y<0)continue;
         if(k<9.5||(this.quality<.8&&k<18)){c.fillStyle=f.kit;c.fillRect(x-.26*k,y-1.42*k,.5*k,.81*k);c.fillStyle=f.face;c.fillRect(x-.151*k,y-1.73*k,.29*k,.32*k);continue}
         c.fillStyle='#18202a';c.fillRect(x-.17*k,y-.78*k,.139*k,.75*k);c.fillRect(x+.036*k,y-.78*k,.138*k,.75*k);
         c.fillStyle=f.kit;c.fillRect(x-.226*k,y-1.383*k,k*.452,k*.67);
         if(k>7){
           c.strokeStyle=f.kit;c.lineWidth=.138*k;c.beginPath();
           for(let d of [-1,1]){c.moveTo(x+.175*d*k,y-1.317*k);c.lineTo(x+.39*d*k,y-(1.14+.43*arms)*k);c.lineTo(x+.52*d*k,y-(1.24+.68*arms)*k)}
           c.stroke()
         }
         c.fillStyle=f.face;c.beginPath();c.arc(x,y-1.56*k,.182*k,0,tau);c.fill();
         c.fillStyle=f.cap?f.kit:'#292635';c.fillRect(x-.173*k,y-1.763*k,.363*k,.145*k);
       }
     }
     const d=block.side*7;
     quad(at(-d,-18.5,12.35),at(-d,18.5,12.35),at(d,18.5,12.35),at(d,-18.5,12.35),'#242c38');
     quad(at(-d,-18.5,12.35),at(-d,18.5,12.35),at(-d,18.5,12.88),at(-d,-18.5,12.88),'#b2bccb')
   }
 }
 precipitation(c,r,a,point,t,near){
   const {w,h,tr}=this,amount=tr.precip,snow=amount<0;
   if(!amount)return;
   if(!this.rainSeeds){
     const rand=randomSource(3861);this.rainSeeds=Array.from({length:2300},(_,i)=>{
       const size=i<1500?88:28;
       return [size,.74+.55*rand(),rand()*size,rand()*size,rand()*17]
     })
   }
   c.strokeStyle=snow?'#ffffffc5':'#deefff95';c.fillStyle='#e2edffae';
   const lines=[[],[],[]];

    const stride=snow?(this.quality<.53?3:this.quality<.85?2:1):(this.quality<.68?2:1);
    for(let i=0;i<2300;i+=stride){
      if(amount!==1&&amount!==-1&&i%13>=13*Math.abs(amount))continue;
      const [size,rate,X,Z,Y]=this.rainSeeds[i],timer=rate*t;
      const x=wrap(X+timer*(snow?1.16:-3.68)-a.x+size/2,size)-size/2+a.x+(snow?.62*Math.sin(timer*2+i):0);
      const z=wrap(Z+timer*(snow?.74:.91)-a.z+size/2,size)-size/2+a.z;
      const y=wrap(Y-timer*(snow?2.36:22),17);
      const dep=(x-a.x)*a.rz-(z-a.z)*a.rx;
      if((near!==null&&(dep<5)!==near)||dep<1.6||dep>size*.48)continue;
      const p=point(x,z,y);
      if(!p||p[0]<-20||p[0]>w+20||p[1]<-32||p[1]>h)continue;
      const seconds=snow?.0035:.012;
      const prev=point(x+seconds*((snow?-1.16:3.68)+r.v*a.rz),z-seconds*(.91+r.v*a.rx),y+(snow?.041:.29));
      if(prev)lines[dep>16?0:dep>7?1:2].push(p[0],p[1],prev[0]+(snow?1:0),prev[1])
    }
    for(const [band,path] of lines.entries()){
      c.beginPath();c.lineWidth=Math.max(.65,h*(snow?.0027:.00083)*(1+band*.55));c.lineCap=snow?'round':'butt';
      for(let j=0;j<path.length;j+=4){c.moveTo(path[j],path[j+1]);c.lineTo(path[j+2],path[j+3])}
      c.stroke()
   }
 }
 roadLights(c,r,point){
   if(!r.fogs&&!r.lights)return;
   // Sample the projected ground plane across each cone.
   const car=r.tr.at(r.s,r.x),sn=Math.sin(r.head),cs=Math.cos(r.head);
   const proj=(x,z)=>point(car.x+(z+2.12)*sn+cs*x,car.z-(z+2.12)*cs+sn*x,.02);
   c.save();c.globalCompositeOperation='screen';
   for(let fog of [true,false]){
     if(!(fog?r.fogs:r.lights))continue;
     const L=fog?24:65,color=fog?'#ffc746':'#b9dfff',origin=r.id===8?.42:.76;
     for(let i=0;i<34;i++){
       let d=L*(i/34)**2,e=L*((i+1)/34)**2;
       const start=proj(0,d),end=proj(0,e);if(!start||!end)continue;
       for(let sign of [-1,1]){
         let x=proj(sign*origin,d),y=proj(sign*origin,e),rad=.56+(fog?.47:.184)*(d+e)*.5;
         const wide=(x[2]+y[2])*.5*rad,mid=(x[0]+y[0])*.5;
         const g=c.createLinearGradient(mid-wide,0,mid+wide,0);
         g.addColorStop(0,color+'00');g.addColorStop(.5,color);g.addColorStop(1,color+'00');
         c.globalAlpha=.61*Math.min(1,e/2.5)*Math.min(1,(1-d/L)*1.6);
         c.fillStyle=g;c.fillRect(mid-wide,y[1],wide*2,x[1]-y[1]+.65)
       }
     }
   }
   c.restore()
 }
 // Use the physical chassis for the rotatable compatibility view, with a
 // low-cost turntable mesh during a drag. Reuse its buffers between angles.
 inspect(r,far){
   const {w,h,c}=this,spin=Math.round(signed(this.orbit)*64)/64;
   const dents=r.free?r.dents:gridWear.get(r)?.body||[0,0,0,0];
   const state=(r.free?'coast:':'race:')+visualKey(r.id,this.parts),key=state+'/'+spin+'/'+dents.join(',');
   if(this.inspectKey!==key){
     if(this.inspectLook!==state){
       if(this.turnCar)free(this.turnCar);
       this.turnCar=makeCar(...tuned(r.id,this.parts).slice(1,4),r.id%3,false,r.id,1,this.parts,!r.free);
       this.inspectLook=state
     }
     dentMesh(this.turnCar,{id:r.id,dents});
     const cam=new T.PerspectiveCamera(38,1,.05,30);
     cam.position.set(-Math.sin(spin)*7,2.52,Math.cos(spin)*7);cam.lookAt(0,.63,0);
     this.inspectPic=rasterModel(this.turnCar,cam,568,null,null,true);this.inspectKey=key
   }
   const img=this.inspectPic,b=Math.min(w*.82,h*(far?.34:.49)*(1+Math.abs(Math.sin(spin))*1.13)),bh=b*img.height/img.width;
   const x=(w-b)/2,y=h*.85-bh;
   this.tagTop=y/h;r.portTag=[.5,this.tagTop,6];
   c.save();c.translate(w/2,h*.85-bh*.11);c.scale(1,.17);glow(c,0,0,b*.66,'#050a12f8');c.restore();
   c.drawImage(img,x,y,b,bh);paintLayer(c,img,r.time,x,y,b,bh)
 }
 inspectTrack(r,far){
   const {c,w,h,tr}=this,yaw=r.head+this.orbit,sn=Math.sin(yaw),cs=Math.cos(yaw);
   const p=tr.at(r.s,r.x),back=far?10:6.25,eye=far?3.5:2.3,f=h*.92,hi=h*.32;
   this.backdrop(-yaw,hi);c.fillStyle=tr.green;c.fillRect(0,hi,w,h);
   const project=(x,z,y)=>{
     const u=x-p.x,v=z-p.z,k=f/Math.max(.13,back+sn*u-cs*v);
     return [w*.5+k*(u*cs+v*sn),hi+k*(eye-y),k,back+sn*u-cs*v]
   };
   const at=(s,d,y)=>{const a=tr.at(s,d);return project(a.x,a.z,y)};
   const face=(a,b,c1,d,col)=>{
     if(Math.max(a[3],b[3],c1[3],d[3])<=.14)return;
     polygon(c,[a[0],a[1],b[0],b[1],c1[0],c1[1],d[0],d[1]],col)
   };
   const items=[];
   for(let j=-54;j<54;j++){
     const a=r.s+j*3,b=a+3;
     face(at(a,-7.65,0),at(a,7.65,0),at(b,7.65,0),at(b,-7.65,0),'#52565b');
     for(const side of [-1,1]){
       face(at(a,side*7.54,0),at(a,side*8.46,0),at(b,side*8.46,0),at(b,side*7.54,0),j%2?'#f6efe5':'#de3036');
       const l=side*(11.8+railDepth(r,side,a)),m=side*(11.8+railDepth(r,side,b)),q=at(a,l,0),t=at(b,m,0);
       if(Math.max(q[3],t[3])<.6)continue;
       items.push([(q[3]+t[3])/2,()=>{
         for(const [low,high,col] of [[0,.78,'#515964'],[.78,.92,'#cbd2d5'],[2.4,2.45,'#394556'],[3.95,4,'#394556']])
           face(at(a,l,low),at(b,m,low),at(b,m,high),at(a,l,high),col)
       }])
     }
   }
   for(const a of this.forest){
     const q=project(a.x,a.z,0);
     if(q[3]<2||q[3]>220||Math.abs(q[0]-w/2)>w/2+q[2]*a.w)continue;
     items.push([q[3],()=>c.drawImage(a.variant?this.secondTree:this.tree,q[0]-.36*q[2]*a.w,q[1]-q[2]*a.h,q[2]*a.w*.72,q[2]*a.h)])
   }
   for(const o of r.bots){
     if(o.finish||o.dnf)continue;
     const q=at(o.s,o.x,0);if(q[3]>1&&q[3]<170)items.push([q[3],()=>this.drawRival(c,o,q,true)])
   }
   for(const [,fn] of items.sort((a,b)=>b[0]-a[0]))fn();
   this.tagPoint=(o,me)=>{const q=at(o.s,o.x,1.35);return me?[.5,this.tagTop,0]:q[3]>.3?[q[0]/w,q[1]/h,q[3]]:null};
   this.inspect(r,far);
   const a={x:p.x-sn*back,z:p.z+cs*back,rx:cs,rz:sn,yaw:-yaw};
   this.precipitation(c,r,a,project,r.time,null)
 }

 drive(r,brake,high){
   updateGuards(r,r.head+(this.orbit||0),high==='seat');
   if(this.orbit&&high!=='seat'){this.inspectTrack(r,high||this.w<this.h);return}
   const now=r.time||(typeof count==='number'?-count:0);
   const fr=Math.floor(now*30);this.nosTime=now;
   if(this.lastS===r.s&&this.lastCam===high&&this.lastBrake===brake&&this.prevFrame===fr&&this.lastYaw===r.head&&this.lastFog===r.fogs&&this.lastLight===r.lights&&!r.online)return;
   this.lastLight=r.lights;
   this.prevFrame=fr;this.lastYaw=r.head;this.lastFog=r.fogs;
   this.lastS=r.s;this.lastCam=high;this.lastBrake=brake;
   const {c,w,h,tr}=this,inside=high==='seat',far=high||w<h,back=inside?0:far?(high?10.6:8.85):6.25,hi=h*(inside?.407:.32);
   const a=tr.at(r.s,r.x),focal=h*(inside?.742:.91),eye=inside?cockpits[r.id][0]:far?3.5:2.3;
   a.rz=Math.sin(r.head);a.rx=Math.cos(r.head);a.x-=back*a.rz;a.z+=back*a.rx;a.yaw=-r.head;
   const bottom=inside?h*.68:h;
   if(inside){c.save();c.beginPath();c.rect(0,0,w,bottom);c.clip()}
   this.backdrop(a.yaw,hi);c.fillStyle=tr.green;c.fillRect(0,hi,w,bottom-hi+1);
   const point=(px,pz,y)=>{
     const dx=px-a.x,dz=pz-a.z,z=dx*a.rz-dz*a.rx;
     if(z<.75)return null;
     return [w/2+focal*(dx*a.rx+dz*a.rz)/z,hi+(eye-y)*focal/z,focal/z]
   };
   const project=(s,x,y)=>{const p=tr.at(s,x);return point(p.x,p.z,y)};
   // The full circuit is prepared in load(), independent of road rows.
   // Draw the same trees at the same locations through bends and lap seams.
   const crowns=[];
   const fog=tr.fog*(r.fogs?.69:1);
   for(const tree of this.forest){
     const x=tree.x-a.x,z=tree.z-a.z,dep=x*a.rz-z*a.rx;
     if(dep<.75||dep*fog>2.65)continue;
     const side=x*a.rx+z*a.rz;
     if(Math.abs(side)>dep*w/(2*focal)+tree.w*.36)continue;
     tree.dep=dep;tree.side=side;crowns.push(tree)
   }
   crowns.sort((a,b)=>b.dep-a.dep);
   for(const {dep,side,h:height,w:span,variant} of crowns){
     const scale=focal/dep;
     c.globalAlpha=Math.exp(-((dep*fog)**2));
     c.drawImage(variant?this.secondTree:this.tree,w*.5+(side-span*.36)*scale,
       hi+(eye-height)*scale,span*.72*scale,height*scale)
   }
   c.globalAlpha=1;
   this.tagPoint=(o,me)=>{
     if(me)return [.5,this.tagTop,0];
     const gap=raceGap(o,r)+back;
     if(gap<-.5||gap>farZ)return null;
     const p=project(o.s,o.x,1.32);
     return p?[p[0]/w,p[1]/h,focal/p[2]]:null
   };
   const rows=[];
   const farZ=clamp(1.7/tr.fog*(r.fogs?1.74:1),52,190);
   const bots=r.bots.filter(b=>!b.finish&&!b.dnf).map(o=>({...o,source:o,d:raceGap(o,r)+back})).filter(o=>o.d>-.5&&o.d<farZ+5).sort((a,b)=>b.d-a.d);

   for(let i=Math.floor((r.s-back+farZ)/3);i>=Math.floor((r.s-back)/3);i--){
     let s=i*3,st=Math.max(s,r.s-back+1),pa=project(st,0,0),pb=project(s+3,0,0);
     if(!pa||!pb)continue;
     const [x,y,t]=pa,[u,v,g]=pb;
     if(y<v)continue;
     const strip=(p,q,co)=>polygon(c,[x+p*t,y+1,x+q*t,y+1,u+q*g,v,u+p*g,v],co);
     strip(-24,24,i%4<2?tr.green:'#627c40');strip(-7.65,7.65,'#56585e');
     const parts=v>bottom?0:Math.min(28,Math.max(1,Math.ceil((y-v)*.059*this.quality)));
     for(let q=0;q<parts;q++){
       const low=q/parts,up=(q+1)/parts;
       const Y=mix(y,v,low),next=mix(y,v,up),center=mix(x,u,(low+up)*.5),T=mix(t,g,low);
       const road=T<110||this.quality<.62?this.mip:this.road;
       const src=wrap(i,6),sy=(src+1-up)*road.height/6;
       if(next<bottom&&t>3&&Y-next>.38){
         const left=center-7.66*T,sw=15.32*T,L=Math.max(left,0),right=Math.min(w,left+sw);
         if(right>L)c.drawImage(road,(L-left)*road.width/sw,sy,(right-L)*road.width/sw,road.height/(6*parts),L,next,right-L,Y-next+1)
       }
     }
     if(tr.precip>0)strip(-7.65,7.65,tr.id===6?'#15162ba6':'#22385068');
     for(let d of [-1,1]){
       strip(7.5*d,7.7*d,'#fff');strip(7.7*d,8.65*d,i%2?'#fff':'#ef2535');
       strip(3*d,3.54*d,'#24263029');
     }
     if(i===-2)for(let j=-15;j<15;j++)for(let q=0;q<2;q++){
       const start=s+1.6+q*.5;
       if(start<r.s-back+1||!project(start,j*.5,0)||!project(start+.5,j*.5,0)||!project(start,(j+1)*.5,0)||!project(start+.5,(j+1)*.5,0))continue;
       polygon(c,[...project(start,j*.5,0).slice(0,2),...project(start,(j+1)*.5,0).slice(0,2),...project(start+.5,(j+1)*.5,0).slice(0,2),...project(start+.5,j*.5,0).slice(0,2)],(j+q)%2?'#fff':'#111')
     }
     for(let q of tr.patches){
       const gap=wrap(s+1.5-q.s+tr.L/2,tr.L)-tr.L/2;
       if(Math.abs(gap)<q.l+(q.kind==='water'?1.5:0)){
         if(q.kind==='water'){
           let last;
           for(let j=0;j<=7;j++){
             const u=clamp((s+3*j/7-q.s)/q.l,-1,1),[lo,hi]=shore(q,u);
             const l=project(q.s+u*q.l,lo,.022),r=project(q.s+u*q.l,hi,.022);
             if(last&&l&&r){
               const [a,b]=last;
               polygon(c,[a[0],a[1]+1,b[0],b[1]+1,r[0],r[1],l[0],l[1]],j%3?'#8fbad48f':'#a3c6d788');
               c.strokeStyle='#c4e6f4a8';c.lineWidth=Math.max(.6,l[2]*.019);c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(...l.slice(0,2));c.moveTo(...b.slice(0,2));c.lineTo(...r.slice(0,2));c.stroke()
             }
             last=l&&r?[l,r]:null
           }
           continue
         }
         const wide=q.w*Math.sqrt(1-(gap/q.l)**2);
         strip(q.x-wide,q.x+wide,q.kind==='mud'?'#6c4832':q.kind==='ice'?'#c2dfe9':'#6090b9');
         strip(q.x-wide*.73,q.x-wide*.65,q.kind==='mud'?'#483325':'#d6ecff')
       }
     }
     
     rows.push([i,x,y,t,u,v,g,s])
   }
   if(tr.precip>0){
     for(const o of bots){
       if(o.d>farZ)continue;const p=project(r.s+o.d-back,o.x,0);if(!p)continue;
       const b=2.33*p[2];c.save();c.translate(p[0],p[1]);c.scale(1,-1.23);c.globalAlpha=.31;
       c.drawImage(this.sprites[o.id],-b/2,-b*.59,b,b*.62);c.restore();
       for(let d of [-1,1])glow(c,p[0]+b*d*.15,p[1]+b*.096,b*.14,'#ff33484c')
     }
     const rand=randomSource(631);c.strokeStyle='#c9ddec6c';c.lineWidth=1;
     for(let i=0;i<200*this.quality;i++){
       const d=rand()*35-5,gap=wrap(Math.floor(r.s/35)*35+d-r.s+5,35)-5,p=project(r.s+gap,rand()*15-7.5,.021);
       if(!p||p[0]<0||p[0]>w||p[1]>bottom)continue;
       const rad=p[2]*.115*wrap(now*3.1+i*.722,1);
       c.beginPath();c.ellipse(p[0],p[1],rad,.17*rad,0,0,tau);c.stroke()
     }
   }
   this.roadLights(c,r,point);
   this.drawStand(c,a,point,farZ,now);
   for(const [i,x,y,t,u,v,g,s] of rows){
     for(let d of [-1,1]){
       const b=x+(11.8+railDepth(r,d,s))*t*d,e=u+(11.8+railDepth(r,d,s+3))*g*d;
       polygon(c,[b,y,b,y-t,e,v-g,e,v],'#596376');
       polygon(c,[b,y-t,b,y-.87*t,e,v-.87*g,e,v-g],'#e8e8ec');
       if(i%2===0){c.fillStyle='#283445';c.fillRect(b,y-t*4,t*.08,3*t)}
       for(let height of [2.4,3.95])polygon(c,[b,y-t*height,b,y-t*(height+.032),e,v-g*(height+.032),e,v-g*height],'#333d4b')
     }
     if(i%100===20)c.drawImage(this.ad,x-12*t,y-8*t,24*t,3*t);
     for(const o of bots)if(o.d>=5&&o.d>=s-r.s+back&&o.d<s-r.s+back+3){
       if(o.d>farZ)continue;const p=project(r.s+o.d-back,o.x,0);if(!p)continue;
       this.drawRival(c,o,p,true)
     }
   }
   // The front of a passing car stays in shot after its centre passes
   // the camera. Draw near rivals independently of the visible road rows.
   for(const o of bots)if(o.d<5){
     const p=project(o.s,o.x,0);if(!p)continue;
     this.drawRival(c,o,p,true)
   }
   if(tr.fog>.008){
     if(tr.id===3||tr.id===4||tr.id===7)for(let j=0;j<14;j++){
       const p=project(r.s+wrap(j*38-r.s,83)+15,Math.sin(j*34+now*.36)*8,1.42);
       if(p&&p[2]<h*.08){
         c.save();c.translate(p[0],p[1]);c.scale(1,.182);glow(c,0,0,p[2]*16,tr.haze+(tr.id===3?'33':'20'));c.restore()
       }
     }
     c.globalAlpha=clamp(tr.fog*29,0,.91)*(r.fogs?.44:1);c.fillStyle=grad(c,0,hi-h*.14,0,hi+h*.21,tr.haze+'00',tr.haze,tr.haze+'00');c.fillRect(0,hi-h*.14,w,h*.35);c.globalAlpha=1
   }
   if(tr.light<.94){
      c.fillStyle='rgba(6,14,39,'+(1-tr.light)*.53+')';c.fillRect(0,0,w,bottom)
   }
   this.precipitation(c,r,a,point,now,inside?null:false);
   if(inside){
     liteMirrors(this,r,a);c.restore();return
   }
   const img=this.sprites.hero,b=Math.min(w*.67,h*(far?.34:.49)),bh=img.height*b/img.width;
   const d=1.44*b,contact=this.contacts.hero;
   if(tr.precip>0||r.hazard==='water'){
     contact.reflection??=roadReflection(img);
     c.save();c.globalAlpha=r.hazard==='water'?.59:.32;
     c.drawImage(contact.reflection,(w-b)/2,h*.85+contact.rear*b*1.65,b,bh*.79);c.restore()
   }
   c.drawImage(contact.image,(w-d)/2,h*.85-d*.5,d,d);
   this.tagTop=.85-bh/h;liteGlow(c,w/2,h*.839,b,this.parts);
   if(gridWear.has(r)){
     const dents=gridWear.get(r).body,film=filmLayers.get(img);
     c.save();c.translate(w*.5,h*.85);liteDent(c,img,b,bh,dents);
     if(film){c.globalAlpha*=.5+.5*Math.sin(now*.83);liteDent(c,film,b,bh,dents)}
     c.restore()
   }else{
     c.drawImage(img,(w-b)/2,h*.85-bh,b,bh);
     paintLayer(c,img,now,(w-b)/2,h*.85-bh,b,bh)
   }
   drawExhaust(c,this.outlets?.hero,(w-b)/2,h*.85-bh,b,bh,r,now);
   const pulse=r.splash,tail=pulse?clamp(1-(now-pulse.at)/.58,0,1):0;
   if((tr.precip||r.hazard||r.hand||Math.abs(r.x)>7.55||tail)&&r.v>4){
     const soil=r.hazard==='mud'||Math.abs(r.x)>7.55||(tail&&pulse.mud);
     const strength=Math.min(1,r.v/30)*((r.hazard==='water'?1.16:soil?.9:.66)+tail*(pulse?.power||0)*1.11);
     const amount=Math.round((80+strength*87)*this.quality);
     for(let i=0;i<amount;i++){
       const life=wrap(i*.618+now*(2.15+.19*Math.sin(i)),1),d=i%2?1:-1;
       const force=strength*(1+d*.33*tail*(pulse?.bias||0));
       const p=project(r.s+(i%3?-1:1)*1.42-life*3.18,r.x+d*(.78+life*force*(1.1+.73*Math.cos(i*13))),.07+life*(1-life)*(2.68+Math.cos(i)*1.81)*force);
       if(!p||p[1]>h*1.1)continue;
       const k=p[2]*(.003+.013*(i%9)/9)*force+.55;
       c.fillStyle=soil?(i%3?'#74452dd0':'#b99056ba'):(i%4?'#d7f0ffb3':'#79addb9a');
       c.beginPath();c.ellipse(p[0],p[1],k,k*(soil?1.13:1.75),d*.9*(life-.5),0,tau);c.fill()
     }
   }
   this.precipitation(c,r,a,point,now,true);
   if((brake||r.hand)&&r.v>0)glow(c,w/2,h*.85-bh*.15,b*.1,'#ff2600fa')
 }
}
