'use strict';
// CPU projection for browsers without WebGL. Use the same road network,
// elevations, obstacles, live peer and camera bearing as the GPU scene.
function coastLite(v,r,brake,high){
 const {w,h,c}=v,inside=high==='seat',far=high===true||w<h;
 const data=r.region;
 const render=(w,h,eye,dist,yaw,mirror)=>{
   const sn=Math.sin(yaw),cs=Math.cos(yaw),x=r.px-sn*dist,z=r.pz+cs*dist;
   const y=altitude(x,z)+eye,mid=h*(mirror?.39:inside?.412:.347),f=mirror?h*1.52:Math.max(w*.513,h*(inside?.74:.963))/(1+(r.boosting?.09:0));
   const rise=(altitude(r.px+sn*11,r.pz-cs*11)-r.y)/11,range=mirror?146:815;
   const horizon=clamp(mid+rise*f,h*.15,h*.66);
   const dep=(a,b)=>(a-x)*sn-(b-z)*cs;
   const at=(a,b,Y)=>{
     const depth=dep(a,b),k=f/Math.max(.45,depth);
     let plane=mid+(y-Y+rise*depth)*k;
     if(depth>32){
       const fade=easeHill((depth-32)/129);
       plane=mix(plane,horizon+eye*k,fade)
     }
     return [w*.5+((a-x)*cs+(b-z)*sn)*k,depth>15?Math.max(horizon,plane):plane,k,depth]
   };
   c.fillStyle='#aacddb';c.fillRect(0,0,w,h);
   if(!mirror)v.backdrop(yaw,horizon);
   c.fillStyle=grad(c,0,horizon-h*.105,0,h,'#b4c6bc','#838e61','#7f874b','#778236');
   c.fillRect(0,horizon,w,h-horizon);
   if(r.pz>1620){
     const sea=grad(c,0,horizon,0,horizon+h*.23,'#769fba','#138696','#47b6ad');
     for(let i=0;i<32;i++){
       const t=i*w/32,slope=((t-w*.5)/f)*sn-cs;
       if(slope<.01)continue;
       const beach=horizon+(y+4)*f*slope/Math.max(1,2348-z);
       c.fillStyle='#dccda6';c.fillRect(t,horizon,w/32+1,(beach-horizon)*1.24);
       c.fillStyle=sea;c.fillRect(t,horizon,w/32+1,beach-horizon)
     }
   }
   const quad=(p,q,u,t,col)=>{
     c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineTo(u[0],u[1]);c.lineTo(t[0],t[1]);c.closePath();c.fillStyle=col;c.fill()
   };
   const roads=[],items=[],maxSlope=w/(f*2);
   for(const road of data.roads){
     const ps=road.ps,W=road.width;
     if(mirror&&!road.city&&r.px< -500&&r.px> -1400&&Math.abs(r.pz)<420)continue;
     for(let j=1;j<ps.length;j++){
       const a=ps[j-1],b=ps[j],d=dep(a.x,a.z);
       if(d< -19||d>range||Math.abs((a.x-x)*cs+(a.z-z)*sn)>Math.max(1,d)*maxSlope+28)continue;
       const off=(p,l)=>{const u=p.x+l*p.rx,t=p.z+l*p.rz;return at(u,t,altitude(u,t))};
       const l=off(a,-W),t=off(a,W),u=off(b,W),p=off(b,-W);
       if(Math.max(l[3],t[3],u[3],p[3])<.52)continue;
       roads.push({l,t,u,p,d,W,j,a,b,city:road.city})
     }
   }
   roads.sort((a,b)=>b.d-a.d);
   const fade=grad(c,0,mid-.08*h,0,h,'#a6bbc1','#686e75','#414550','#323641');
   for(const a of roads){
     quad(a.l,a.t,a.u,a.p,fade);c.strokeStyle=fade;c.lineWidth=1.5;c.stroke()
   }
   for(const [u,t,b,d] of [[-1080,0,92,92],[-360,1150,235,135]]){
     if(Math.hypot(u-x,t-z)>650||dep(u,t)<-300)continue;
     for(let i=-b;i<b;i+=20)for(let j=-d;j<d;j+=20){
       const a=u+i,e=t+j,U=u+Math.min(i+20,b),V=t+Math.min(j+20,d);
       if(dep(a,e)<-28)continue;
       quad(at(a,e,0),at(U,e,0),at(U,V,0),at(a,V,0),fade);c.strokeStyle=fade;c.lineWidth=1.6;c.stroke()
     }
   }
   for(const a of roads){
     if(a.d>410||data.plaza(a.a.x,a.a.z)||a.city&&Math.abs(wrap(a.a.x+1200,240)-120)<18&&Math.abs(wrap(a.a.z+120,240)-120)<18)continue;
     const stripe=(l,t,color)=>{
       const edge=(p,b)=>at(p.x+b*p.rx,p.z+b*p.rz,altitude(p.x+b*p.rx,p.z+b*p.rz));
       quad(edge(a.a,l),edge(a.a,t),edge(a.b,t),edge(a.b,l),color)
     };
     for(const side of [-1,1]){
       stripe((a.W-.44)*side,(a.W-.22)*side,'#dcdfda');
       stripe(.05*side,.175*side,a.city?'#ffd790':'#dedbd0');
       if(a.j%2)stripe((a.W*.49-.09)*side,(a.W*.49+.09)*side,'#dfe2e2');
       if(a.city){
         stripe(a.W*side,(a.W+7.5)*side,'#9b9d9a');
         stripe(a.W*side,(a.W+.33)*side,'#dedfd8')
       }
     }
   }
   if(Math.hypot(x+360,z-1150)<430){
     for(const X of [-500,-360,-220])for(let i=0;i<5;i++){
       const rad=23+i*6,ox=X+Math.cos(i*31)*4,oz=1150+Math.sin(i*17)*5;
       let last;
       for(let j=0;j<=72;j++){
         const a=j*tau/72,p=at(ox+Math.cos(a)*rad,oz+Math.sin(a)*rad,0);
         if(last&&p[3]>.3&&last[3]>.3){
           c.beginPath();c.moveTo(last[0],last[1]);c.lineTo(p[0],p[1]);c.lineWidth=Math.max(.5,.31*p[2]);c.strokeStyle='#1d1f244f';c.stroke()
         }
         last=p
       }
     }
     for(const a of [1015,1285])for(let i=0;i<48;i++){
       const b=-580+i*9.3,p=at(b,a,0),q=at(b+9.3,a,0);
       if(p[3]>1&&q[3]>1)quad(p,q,[q[0],q[1]-q[2]],[p[0],p[1]-p[2]],i%2?'#de4841':'#fff6d2')
     }
   }
   if(!mirror){
     // Blended asphalt grain plus ambient occlusion around the tyres.
     c.save();c.globalAlpha=.22;c.globalCompositeOperation='overlay';
     c.drawImage(v.mip,0,mid,w,h-mid);c.restore();
     if(r.lights||r.fogs){
       c.save();c.translate(w*.5,h*.54);c.scale(1,.37);glow(c,0,0,w*.31,r.fogs?'#ffda6380':'#f3ffff88');c.restore()
     }
   }
   const queue=(b,kind,size)=>{
     const d=dep(b.x,b.z);
     if(d< -size||d>range||Math.abs((b.x-x)*cs+(b.z-z)*sn)>Math.max(1,d)*maxSlope+size)return;
     items.push({b,d,kind})
   };
   for(const b of data.houses)queue(b,0,52);
   for(const a of data.trees)queue(a,1,7);
   for(const a of data.lamps)queue(a,2,4);
   for(const a of data.wind)queue(a,3,36);
   queue({x:-2220,z:2205},4,14);queue({x:2800,z:470},5,30);
   for(const b of r.bots){
     if(!mirror)b.portTag=null;
     if(!b.dnf)queue({x:b.px,z:b.pz,peer:b},6,2)
   }
   items.sort((a,b)=>b.d-a.d);
   for(const {b,d,kind} of items){
     const p=at(b.x,b.z,b.base??altitude(b.x,b.z)),[X,Y,k]=p;
     if(d<.4&&kind!==0)continue;
     c.globalAlpha=clamp(1-(d/range)**1.86,.12,1);
     if(kind===0){
       const side=(a,t,u,vv,dark)=>{
         let l=at(a,t,0),q=at(u,vv,0);
         if(l[3]<.5&&q[3]<.5)return;
         if(l[3]<.5){const h=(.5-l[3])/(q[3]-l[3]);l=at(mix(a,u,h),mix(t,vv,h),0)}
         if(q[3]<.5){const h=(.5-q[3])/(l[3]-q[3]);q=at(mix(u,a,h),mix(vv,t,h),0)}
         if(l[0]>q[0])[q,l]=[l,q];
         const width=q[0]-l[0],height=b.h;
         if(width<.8||q[0]<0||l[0]>w)return;
         const A=[l[0],l[1]-height*l[2]],B=[q[0],q[1]-height*q[2]];
         v.liteGlass??=[];
         if(!v.liteGlass[b.kind]){const layer=canvas(256,256);layer.drawImage(portFacade(b.kind),0,0,256,256);v.liteGlass[b.kind]=layer.canvas}
         const pic=v.liteGlass[b.kind];
         const n=clamp(Math.ceil(width/(mirror?19:11)),1,48);
         const floors=Math.ceil(height/56);
         for(let j=0;j<n;j++){
           const f=j/n,m=mix(l[2],q[2],f),top=mix(A[1],B[1],f),bottom=mix(l[1],q[1],f);
           const x=l[0]+width*f;
           if(x+width/n<0||x>w)continue;
           for(let k=0;k<floors;k++)c.drawImage(pic,256*f,0,256/n,256,x,top+(bottom-top)*k/floors,width/n+1.1,m*height/floors+1)
         }
         if(dark)quad(A,B,q,l,'#0e203755');
         quad([l[0],l[1]-l[2]*4],[q[0],q[1]-q[2]*4],q,l,'#1d3344');
         if(d<156)for(let k=0;k<8;k++){
           const p=k/8,q1=p+.103,d1=l[0]+width*p,d2=l[0]+width*q1,g=mix(l[1],q[1],p),G=mix(l[1],q[1],q1),z1=mix(l[2],q[2],p),z2=mix(l[2],q[2],q1);
           quad([d1,g-z1*3.86],[d2,G-z2*3.86],[d2,G-.3*z2],[d1,g-.3*z1],k===1||k===5?'#b39471':'#375165')
         }
         quad([l[0],l[1]-l[2]*5],[q[0],q[1]-q[2]*5],[q[0],q[1]-q[2]*4],[l[0],l[1]-l[2]*4],['#91c1d9','#d45647','#f1e1cd','#89a6a8'][b.kind])
       };
       const l=b.x-b.w*.5,u=b.x+b.w*.5,dz=b.z-b.d*.5,uz=b.z+b.d*.5;
       if(x<l||x>u)side(x<l?l:u,dz,x<l?l:u,uz,x<l);
       if(z<dz||z>uz)side(l,z<dz?dz:uz,u,z<dz?dz:uz,z<dz)
     }else if(kind===1){
       const h=b.h*k;if(h<2)continue;
       if(d<180){c.fillStyle='#0a1c284c';c.beginPath();c.ellipse(X-h*.16,Y,h*.38,h*.043,0,0,tau);c.fill()}
       if(!v.pineMips)v.pineMips=[v.tree,v.secondTree].map(img=>{const l=canvas(96,128);l.drawImage(img,0,0,96,128);return l.canvas});c.drawImage(h>200?(b.rot>3?v.tree:v.secondTree):v.pineMips[b.rot>3?0:1],X-h*.391,Y-h*1.053,h*.782,h*1.06)
     }else if(kind===2){
       c.fillStyle='#424f59';c.fillRect(X-k*.093,Y-9*k,.19*k,9*k);
       c.fillStyle='#525963';c.fillRect(X-2*k,Y-9*k,3.8*k,.19*k)
     }else if(kind===3){
       c.fillStyle='#e7e8d9';c.fillRect(X-k,Y-62*k,k*2,62*k);
       c.save();c.translate(X,Y-62*k);c.rotate(r.time*.66);
       for(let i=0;i<3;i++){c.rotate(tau/3);polygon(c,[-1.2*k,0,1.2*k,0,.4*k,-27*k],c.fillStyle)}
       c.restore()
     }else if(kind===4){
       for(let j=0;j<7;j++){c.fillStyle=j%2?'#bd4134':'#fff4db';c.fillRect(X-4*k,Y-5*k*(j+1),8*k,5*k)}
       polygon(c,[X-6*k,Y-35*k,X,Y-41*k,X+6*k,Y-35*k],'#1b3341')
     }else if(kind===5){
       c.fillStyle='#d5dfe6';c.beginPath();c.arc(X,Y-24*k,26*k,Math.PI,tau);c.fill();
       c.fillStyle='#889daf';c.fillRect(X-26*k,Y-24*k,52*k,24*k)
     }else if(kind===6){
       const o=b.peer;
       if(!mirror)o.portTag=[X/w,(Y-1.42*k)/h,d];
       v.drawRival(c,o,p)
     }
   }
   c.globalAlpha=1;
   if(!mirror){
     c.save();c.globalAlpha=.12;c.globalCompositeOperation='multiply';
     const sun=c.createRadialGradient(w*.52,h*.5,h*.14,w*.5,h*.5,w*.66);
     sun.addColorStop(0,'#ffffff');sun.addColorStop(1,'#0e1a36');c.fillStyle=sun;c.fillRect(0,0,w,h);c.restore()
   }
 };
 const yaw=r.head+(inside?0:r.slip*.63);
 v.nosTime=r.time;
 render(w,h,inside?1.14:far?3.7:2.39,inside?0:far?10.3:6.42,yaw,false);
 if(inside){
   for(const m of cabinMirrors(w,h,r.id)){
     c.save();c.translate(m.x+m.width,m.y);c.scale(-1,1);c.beginPath();c.rect(0,0,m.width,m.height);c.clip();
     render(m.width,m.height,1.05,0,r.head+Math.PI-m.side*.19,true);c.restore()
   }
   return
 }
 const img=v.sprites.hero,b=Math.min(w*.67,h*(far?.34:.49)),bh=img.height*b/img.width;
 r.portTag=[.5,.85-bh/h,6];
 c.save();c.translate(w/2,h*.85);c.scale(1,.26);glow(c,0,-b*.31,b*.84,'#060c14fc');glow(c,0,-b*.24,b*.55,'#00020af8');for(const d of [-1,1])glow(c,b*.39*d,-b*.33,b*.22,'#02040aff');c.restore();
 liteGlow(c,w/2,h*.839,b,v.parts);
 c.save();c.translate(w/2,h*.85);c.transform(1,0,-r.slip*.69,1,0,0);
 c.drawImage(img,-b/2,-bh,b,bh);paintLayer(c,img,r.time,-b/2,-bh,b,bh);
 drawExhaust(c,v.outlets.hero,-b/2,-bh,b,bh,r,r.time);c.restore();
 if(r.sliding||r.dirt&&r.v>5)for(let j=0;j<14;j++){
   const k=wrap(j*.271+r.time*1.8,1);
   c.globalAlpha=1-k;glow(c,w*.5+(j%2?1:-1)*b*(.36+k*.32),h*.84-b*k*.21,b*(.12+k*.31),r.dirt?'#be935e85':'#f8f6ff96')
 }
 c.globalAlpha=1
}
