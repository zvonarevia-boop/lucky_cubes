'use strict';
// WebGL-free renderer. Rasterize the same car meshes to reusable sprites with
// a depth buffer and interpolated vertex lighting, then project the circuit.
function carSprite(id,angle,front,width){
 const car=makeCar(...cars[id].slice(1,4),id%3,width<300,id);
 const camera=new T.PerspectiveCamera(front?27:38,1,.05,30);
 const radius=front?8:6.25;
 camera.position.set(Math.sin(angle)*radius,front?2.02:2.3,Math.cos(angle)*radius);
 camera.lookAt(0,.52,0);camera.updateMatrixWorld();car.updateMatrixWorld();
 const pts=[],light=new T.Vector3(-.2,.9,.42).normalize(),eye=camera.position.clone().normalize(),half=eye.clone().add(light).normalize();
 let u=2,v=2,x=-2,y=-2;
 car.traverse(o=>{
   if(!o.isMesh)return;
   const {position,normal,uv}=o.geometry.attributes,m=o.material,arr=[],base=m.color.clone().convertLinearToSRGB();
   for(let j=0;j<position.count;j++){
     let p=new T.Vector3().fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld).project(camera);
     let n=new T.Vector3().fromBufferAttribute(normal,j).transformDirection(o.matrixWorld);
     const gloss=Math.pow(Math.max(0,n.dot(half)),24/m.roughness)*.76;
     const rim=Math.max(0,.94-Math.abs(n.dot(eye)))**4*(1-m.roughness);
     const dim=.52+.44*Math.max(n.dot(light),0)+n.y*.23;
     const bright=gloss+rim*.36+(n.y>.65?.068:0);
     u=Math.min(p.x,u);v=Math.min(-p.y,v);x=Math.max(p.x,x);y=Math.max(-p.y,y);
     arr.push([p.x,-p.y,p.z,...[base.r,base.g,base.b].map(b=>(b*dim+bright)*255),uv?.getX(j),uv?.getY(j)])
   }
   pts.push({arr,idx:o.geometry.index.array,map:m.map?.image})
 });
 const scale=(width-2)/(x-u),h=Math.ceil((y-v)*scale)+2,c=canvas(width,h),im=c.createImageData(width,h);
 const z=new Float32Array(width*h).fill(10),data=im.data;
 for(const {arr,idx,map} of pts){
   const tex=map?.getContext('2d').getImageData(0,0,map.width,map.height).data;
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
       data[i*4+3]=255
     }
   }
 }
 c.putImageData(im,0,0);free(car);return c.canvas
}
class LiteView {
 constructor(el){this.el=el;this.c=el.getContext('2d');this.quality=1;this.sprites={};this.road=asphalt()}
 load(i,id){
   if(i!==this.index){this.tr=circuits[i];this.index=i;
     const sky=canvas(3072,416),tree=canvas(144,216);
     sky.drawImage(panorama(i),0,0,6144,832,0,0,3072,416);this.sky=sky.canvas;
     tree.drawImage(nature(this.tr.biome),0,0,144,216);this.tree=tree.canvas;
     this.ad=branding();
     if(typeof createImageBitmap==='function')for(const k of ['sky','tree','ad']){
       const original=this[k];
       createImageBitmap(original).then(pic=>{if(this[k]===original)this[k]=pic;else pic.close()}).catch(()=>{})
     }
   }
   this.id=id
 }
 size(race=false){
  const k=Math.min(devicePixelRatio,1.7,(race?1150:1700)/innerWidth)*(race?this.quality:1);
  this.lastS=null;this.w=this.el.width=Math.round(innerWidth*k);this.h=this.el.height=Math.round(innerHeight*k)
 }
 grid(r){
   this.size(true);this.lastS=null;
   for(const i of [this.id,...r.bots.map(o=>o.id)])if(!this.sprites[i]||i===this.id)this.sprites[i]=carSprite(i,0,false,i===this.id?680:226)
 }
 backdrop(theta,hi){
   const {w,h,c,sky}=this;
   const unit=Math.max(w/1970,h/1140);
   const area=w/(unit*2),src=wrap(1550-theta*489-area/2,sky.width),sy=hi/(unit*2);
   const chunk=Math.min(area,sky.width-src),dw=Math.ceil(chunk*unit*2);
   c.drawImage(sky,src,416-sy,chunk,sy,0,0,dw,hi+1);
   if(dw<w)c.drawImage(sky,0,416-sy,area-chunk,sy,dw,0,w-dw,hi+1)
 }
 menu(angle=0){
   this.size();let {w,h,c}=this;
   const port=w<h,hh=h*(port?.5:.414);
   this.backdrop(-1,hh);
   c.fillStyle=this.tr.green;c.fillRect(0,hh,w,h);
   for(let i=-1;i<30;i++){
     let y=h*(.12+Math.sin(i*37)*.046);
     c.drawImage(this.tree,i*w/24,hh-y,y*.65,y)
   }
   for(let i=-1;i<6;i++)c.drawImage(this.ad,i*h*.57,hh-h*.055,h*.57,h*.072);
   c.drawImage(this.road,0,hh+h*.025,w,h*.85);
   polygon(c,[0,hh+h*.02,w,hh+h*.02,w,hh+h*.04,0,hh+h*.17],'#fff');
   for(let i=0;i<15;i++)polygon(c,[w*i/15,hh+h*.023,w*(i+1)/15,hh+h*.023,w*(i+1)/15,hh+h*(.15-.12*(i+1)/15),w*i/15,hh+h*(.15-.12*i/15)],i%2?'#ee3040':'#fafafa');
   c.fillStyle=grad(c,0,hh,0,h,'#10151d22','#ffffff1a','#05081274');c.fillRect(0,hh,w,h);
   const sprite=carSprite(this.id,Math.PI+.94-angle,true,angle?620:1160);
   const bw=Math.min(w*(port?.91:.58),h*1.17),bh=bw*sprite.height/sprite.width,cx=port?w*.5:w*.66,cy=port?h*.56:h*.535;
   c.save();c.translate(cx,cy+bh*.31);c.rotate(-.16);c.scale(1,.16);glow(c,0,0,bw*.63,'#000000fc');glow(c,0,0,bw*.53,'#000000ff');c.restore();
   c.drawImage(sprite,cx-bw*.5,cy-bh*.5,bw,bh)
 }
 drive(r,brake,high){
   const fr=crowdFrame(r.time);
   if(this.lastS===r.s&&this.lastCam===high&&this.lastBrake===brake&&this.prevFrame===fr&&this.lastYaw===r.head&&this.lastFog===r.fogs)return;
   this.prevFrame=fr;this.lastYaw=r.head;this.lastFog=r.fogs;
   this.lastS=r.s;this.lastCam=high;this.lastBrake=brake;
   const {c,w,h,tr}=this,far=high||w<h,back=far?(high?10.6:8.85):6.25,hi=h*.32;
   const a=tr.at(r.s,r.x),focal=h*.91,eye=far?3.5:2.3;
   a.rz=Math.sin(r.head);a.rx=Math.cos(r.head);a.x-=back*a.rz;a.z+=back*a.rx;a.yaw=-r.head;
   this.backdrop(a.yaw,hi);c.fillStyle=tr.green;c.fillRect(0,hi,w,h);
   const project=(s,x,y)=>{
     const p=tr.at(s,x),dx=p.x-a.x,dz=p.z-a.z,z=dx*a.rz-dz*a.rx;
     if(z<.75)return null;
     return [w/2+focal*(dx*a.rx+dz*a.rz)/z,hi+(eye-y)*focal/z,focal/z]
   };
   const rows=[],bots=r.bots.filter(b=>!b.finish&&!b.dnf).map(o=>({...o,d:wrap(o.s-r.s+back+4,tr.L)-4})).filter(o=>o.d>1).sort((a,b)=>b.d-a.d);
   const farZ=clamp(1.7/tr.fog*(r.fogs?1.74:1),52,190);
   for(let i=Math.floor((r.s-back+farZ)/3);i>=Math.floor((r.s-back)/3);i--){
     let s=i*3,st=Math.max(s,r.s-back+1),pa=project(st,0,0),pb=project(s+3,0,0);
     if(!pa||!pb)continue;
     const [x,y,t]=pa,[u,v,g]=pb;
     if(y<v)continue;
     const strip=(p,q,co)=>polygon(c,[x+p*t,y+1,x+q*t,y+1,u+q*g,v,u+p*g,v],co);
     strip(-24,24,i%4<2?tr.green:'#627c40');strip(-7.65,7.65,i%6===0?'#585a60':'#56585e');
     for(let d of [-1,1]){
       strip(7.5*d,7.7*d,'#fff');strip(7.7*d,8.65*d,i%2?'#fff':'#ef2535');
       strip(3*d,3.54*d,'#515359');
     }
     if(i===-2)for(let j=-15;j<15;j++)for(let q=0;q<2;q++){
       const start=s+1.6+q*.5;
       if(start<r.s-back+1||!project(start,j*.5,0)||!project(start+.5,j*.5,0)||!project(start,(j+1)*.5,0)||!project(start+.5,(j+1)*.5,0))continue;
       polygon(c,[...project(start,j*.5,0).slice(0,2),...project(start,(j+1)*.5,0).slice(0,2),...project(start+.5,(j+1)*.5,0).slice(0,2),...project(start+.5,j*.5,0).slice(0,2)],(j+q)%2?'#fff':'#111')
     }
     for(let q of tr.patches){
       const gap=wrap(s+1.5-q.s+tr.L/2,tr.L)-tr.L/2;
       if(Math.abs(gap)<q.l){
         const wide=q.w*Math.sqrt(1-(gap/q.l)**2);
         strip(q.x-wide,q.x+wide,q.kind==='mud'?'#6c4832':q.kind==='ice'?'#c2dfe9':'#6090b9');
         strip(q.x-wide*.73,q.x-wide*.65,q.kind==='mud'?'#483325':'#d6ecff')
       }
     }
     
     rows.push([i,x,y,t,u,v,g,s])
   }
   for(const [i,x,y,t,u,v,g,s] of rows){
     for(let d of [-1,1]){
       if(i%3===0){
         const size=10+Math.sin(i*17)*3,tx=x+16*t*d-4*t;
         if(tx<w&&tx+7*t>0)c.drawImage(this.tree,tx,y-size*t,7*t,size*t)
       }
       const b=x+11.8*t*d,e=u+11.8*g*d;
       if(d===-1&&wrap(s+70,tr.L)<224&&Math.abs(b-w/2)<w*.94){
         c.drawImage(spectators()[fr],0,0,1024,256,b-12*t,y-6*t,12*t+1,6*t);
         c.fillStyle='#383e52';c.fillRect(b-12*t,y-6.3*t,12*t+2,.36*t)
       }
       polygon(c,[b,y,b,y-t,e,v-g,e,v],'#596376');
       polygon(c,[b,y-t,b,y-.87*t,e,v-.87*g,e,v-g],'#e8e8ec');
       if(i%2===0){c.fillStyle='#283445';c.fillRect(b,y-t*4,t*.08,3*t)}
     }
     if(i%100===20)c.drawImage(this.ad,x-12*t,y-8*t,24*t,3*t);
     for(const o of bots)if(o.d>=s-r.s+back&&o.d<s-r.s+back+3){
       const p=project(r.s+o.d-back,o.x,0);if(!p)continue;
       const img=this.sprites[o.id],b=p[2]*2.33;
       c.fillStyle='#111827a0';c.beginPath();c.ellipse(p[0],p[1]+b*.03,b*.55,b*.11,0,0,tau);c.fill();
       c.drawImage(img,p[0]-b/2,p[1]-b*.56,b,b*.64)
     }
   }
   if(tr.fog>.008){
     c.globalAlpha=clamp(tr.fog*29,0,.91)*(r.fogs?.44:1);c.fillStyle=grad(c,0,hi-h*.14,0,hi+h*.21,tr.haze+'00',tr.haze,tr.haze+'00');c.fillRect(0,hi-h*.14,w,h*.35);c.globalAlpha=1
   }
   const img=this.sprites[this.id],b=Math.min(w*.67,h*(far?.34:.49)),bh=img.height*b/img.width;
   c.save();c.translate(w/2,h*.85);c.scale(1,.3);glow(c,0,0,b*.67,'#020409fb');c.restore();
   c.drawImage(img,(w-b)/2,h*.85-bh,b,bh);
   if((brake||r.hand)&&r.v>0)glow(c,w/2,h*.85-bh*.15,b*.1,'#ff2600fa')
 }
}
