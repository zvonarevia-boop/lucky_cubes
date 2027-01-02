'use strict';
// CPU projection for browsers without WebGL. Use the same road network,
// elevations, obstacles, live peer and camera bearing as the GPU scene.
function coastLite(v,r,brake,high){
 const {w,h,c}=v,inside=high==='seat',far=high===true||w<h;
 const data=r.region;if(!data.sectors)prepareLiteTown(v,r);
 const render=(w,h,eye,dist,yaw,mirror)=>{
   const sn=Math.sin(yaw),cs=Math.cos(yaw),x=r.px-sn*dist,z=r.pz+cs*dist;
   const y=altitude(x,z)+eye,mid=h*(mirror?.39:inside?.412:.347),f=mirror?h*1.52:Math.max(w*.513,h*(inside?.74:.963))/(1+(r.boosting?.09:0));
   const rise=(altitude(r.px+sn*11,r.pz-cs*11)-r.y)/11,range=mirror?146:profile.detail===2?1230:profile.detail?960:635;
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
       roads.push({l,t,u,p,d,W,j,a,b,city:road.city,surface:roadSurface(road.name)})
     }
   }
   roads.sort((a,b)=>b.d-a.d);
   const fade=grad(c,0,mid-.08*h,0,h,'#a6bbc1','#686e75','#414550','#323641');
   for(const a of roads){
     const col=a.surface==='gravel'?'#92816a':a.surface?'#74452f':fade;
     quad(a.l,a.t,a.u,a.p,col);c.strokeStyle=col;c.lineWidth=1.5;c.stroke()
   }
   for(const [u,t,b,d] of [[-1080,0,92,92],[-360,1150,235,135],...driftLots.map(l=>l.slice(1))]){
     if(Math.hypot(u-x,t-z)>650||dep(u,t)<-300)continue;
     for(let i=-b;i<b;i+=20)for(let j=-d;j<d;j+=20){
       const a=u+i,e=t+j,U=u+Math.min(i+20,b),V=t+Math.min(j+20,d);
       if(dep(a,e)<-28)continue;
       quad(at(a,e,altitude(a,e)),at(U,e,altitude(U,e)),at(U,V,altitude(U,V)),at(a,V,altitude(a,V)),fade);c.strokeStyle=fade;c.lineWidth=1.6;c.stroke()
     }
   }
   for(const a of roads){
     if(a.d>410||data.plaza(a.a.x,a.a.z)||a.city&&Math.abs(wrap(a.a.x+1200,240)-120)<18&&Math.abs(wrap(a.a.z+120,240)-120)<18)continue;
     const stripe=(l,t,color)=>{
       const edge=(p,b)=>at(p.x+b*p.rx,p.z+b*p.rz,altitude(p.x+b*p.rx,p.z+b*p.rz));
       quad(edge(a.a,l),edge(a.a,t),edge(a.b,t),edge(a.b,l),color)
     };
     if(a.surface){
       for(const d of [-1,1])stripe(d*a.W*.36,d*a.W*.41,'#38261680');continue
     }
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
   for(const a of data.crossings){
     const depth=dep(a.x,a.z);
     if(depth<1||depth>192||Math.abs((a.x-x)*cs+(a.z-z)*sn)>depth*maxSlope+19)continue;
     const Q=(u,v)=>at(a.x+a.rx*u+a.rz*v,a.z+a.rz*u-a.rx*v,.025);
     for(let u=-a.w+1;u<a.w-1;u+=1.2){
       const rect=[Q(u,-2.8),Q(u+.62,-2.8),Q(u+.62,2.8),Q(u,2.8)];
       if(rect.every(p=>p[3]>.48))quad(...rect,'#e1e2dacc')
     }
   }
   for(const [,X,Z,W] of driftLots)if(Math.hypot(x-X,z-Z)<390){
     for(const d of [-1,1])for(const rad of [21,29,30.6,38]){
       let prev;
       for(let j=0;j<=60;j++){
         const a=j*tau/60,u=X+W*.4*d+Math.cos(a)*rad,v=Z+Math.sin(a)*rad,p=at(u,v,altitude(u,v));
         if(prev&&prev[3]>.75&&p[3]>.75){c.beginPath();c.moveTo(prev[0],prev[1]);c.lineTo(p[0],p[1]);c.strokeStyle='#191f2a88';c.lineWidth=.47*p[2];c.stroke()}
         prev=p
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
   if(r.strip){
     const a=r.strip;
     for(let q=-a.width;q<a.width;q+=.32){
       const x=a.x+q*a.rx,z=a.z+q*a.rz,pt=at(x,z,altitude(x,z)+.07);
       if(pt[3]<.8||pt[3]>205)continue;
       const [u,v,k]=pt;c.fillStyle=Math.floor(q*3)%2?'#ffb127':'#202736';c.fillRect(u-.2*k,v-.046*k,.42*k,.1*k);
       polygon(c,[u-.068*k,v,u+.068*k,v,u+.037*k,v-k*.27],'#e6effc')
     }
   }
   for(const p of r.walkers)queue(p,11,.8);
   for(const a of data.cameras)queue(a,12,1);
   for(const b of data.houses)queue(b,0,52);
   const radius=Math.ceil(range/160)+1;
   for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
     const X=Math.floor(x/160)+i,Z=Math.floor(z/160)+j,ar=data.sectors.get(X*1000+Z);
     if(!ar||dep(X*160+80,Z*160+80)<-119)continue;
     for(const [kind,a] of ar)queue(a,kind,kind===1?8:6)
   }
   for(const fleet of [r.traffic,r.cops,r.foreign])for(const a of fleet)queue({x:a.px,z:a.pz,auto:a},8,3);
   queue({x:-1098,z:583},10,14);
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
     if(kind===11){
       if(d<.72)continue;
       c.save();c.fillStyle='#11172178';c.beginPath();c.ellipse(X,Y,k*.32,k*.084,0,0,tau);c.fill();
       c.lineCap='round';
       c.globalAlpha*=b.fade??1;const segments=[];
       walkerPose(b,(a,t,rad,col)=>{
         const l=at(a[0],a[2],a[1]),m=at(t[0],t[2],t[1]);
         segments.push([l,m,rad,col])
       });
       // Sort limbs along the view ray for the mirrors and rear views.
       segments.sort((a,b)=>b[0][3]+b[1][3]-a[0][3]-a[1][3]);
       for(const [a,t,rad,col] of segments){
         c.strokeStyle=col;c.lineWidth=Math.max(.82,(a[2]+t[2])*rad);
         c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(t[0],t[1]);c.stroke()
       }
       c.restore();continue
     }
     if(kind===12){
       c.fillStyle='#394452';c.fillRect(X-k*.083,Y-4.9*k,.166*k,4.9*k);
       c.fillStyle='#f6ae33';c.fillRect(X-.38*k,Y-5.06*k,k*.76,k*.63);
       c.fillStyle='#111b2b';c.fillRect(X-.264*k,Y-4.99*k,k*.528,k*.365);
       c.fillStyle='#6395bd';c.fillRect(X-.077*k,Y-4.89*k,k*.154,k*.149);
       const width=k*1.16*Math.max(.2,Math.abs(Math.cos(yaw-b.yaw)));
       c.drawImage(v.sign21??=radarSign(),X-width*.5,Y-3.77*k,width,k*1.45);continue
     }
     if(kind===8){if(d>1.3)liteVehicle(c,b.auto,at,x,z,r.time);continue}
     if(kind===9){
       const ax=b.x+b.dx,az=b.z+b.dz,q=at(ax,az,altitude(ax,az));
       if(q[3]>.5&&p[3]>.5)quad([X,Y-k*.5],[q[0],q[1]-q[2]*.5],[q[0],q[1]-q[2]*.93],[X,Y-k*.93],'#aab4bf');
       continue
     }
     if(kind===10){
       c.fillStyle='#142936';c.fillRect(X-k*6,Y-6*k,k*12,k*4);
       c.fillStyle='#84fff7';c.font='bold '+(k*1.04)+'px Arial';c.textAlign='center';c.fillText('АВТОСАЛОН',X,Y-k*3.5);continue
     }
     if(kind===7){
       c.fillStyle='#253444';c.fillRect(X-.075*k,Y-5*k,.15*k,5*k);
       c.fillStyle='#101928';c.fillRect(X-.38*k,Y-5.62*k,.76*k,1.88*k);
       const phase=lightPhase(r.clock20,b.axis);
       c.fillStyle=['#ff1940','#ffb11a','#19ff9f'][phase];c.beginPath();c.arc(X,Y-(5.27-.57*phase)*k,.221*k,0,tau);c.fill();continue
     }
     const fallen=r.fallen.get(b.uid);
     if(fallen){
       const pose=fallPose(b,fallen,r.time),q=at(pose.x,pose.z,pose.y);
       if(q[3]<.45)continue;
       const across=Math.sin(pose.dir-yaw)*Math.sin(pose.angle),up=Math.cos(pose.angle);
       c.save();c.translate(q[0],q[1]);c.rotate(Math.atan2(across,up));
       c.scale(q[2]/k,q[2]/k*Math.max(.089,Math.hypot(across,up)));c.translate(-X,-Y)
     }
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
       const h=b.h*k;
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
       if(!o.sunk)v.drawRival(c,o,p)
     }
     if(fallen)c.restore()
   }
   c.globalAlpha=1;
   if(!mirror){
     c.save();c.globalAlpha=.12;c.globalCompositeOperation='multiply';
     const sun=c.createRadialGradient(w*.52,h*.5,h*.14,w*.5,h*.5,w*.66);
     sun.addColorStop(0,'#ffffff');sun.addColorStop(1,'#0e1a36');c.fillStyle=sun;c.fillRect(0,0,w,h);c.restore()
   }
 };
 const yaw=r.head+(inside?0:r.slip*.63+(v.orbit||0));
 v.nosTime=r.time;
 render(w,h,inside?1.14:far?3.7:2.39,inside?0:far?10.3:6.42,yaw,false);
 if(inside){
   for(const m of cabinMirrors(w,h,r.id)){
     c.save();c.translate(m.x+m.width,m.y);c.scale(-1,1);c.beginPath();c.rect(0,0,m.width,m.height);c.clip();
     render(m.width,m.height,1.05,0,r.head+Math.PI-m.side*.19,true);c.restore()
   }
   return
 }
 if(v.orbit){v.inspect(r,far);return}
 const img=v.sprites.hero,b=Math.min(w*.67,h*(far?.34:.49)),bh=img.height*b/img.width;
 r.portTag=[.5,.85-bh/h,6];
 const d=1.44*b,shade=v.contacts.hero.image;
 c.save();c.translate(w/2,h*.85);c.transform(1,0,-r.slip*.69,1,0,0);
 if(r.sunk)c.globalAlpha=clamp(r.sunk-r.time-2,0,1);
 c.drawImage(shade,-d/2,-d/2,d,d);c.restore();
 liteGlow(c,w/2,h*.839,b,v.parts);
 c.save();c.translate(w/2,h*.85);c.transform(1,0,-r.slip*.69,1,0,0);
 if(r.sunk)c.translate(0,bh*Math.min(1,(r.time+3-r.sunk)*.72));
 liteDent(c,img,b,bh,r.dents);
 const film=filmLayers.get(img);
 if(film){
   c.save();c.globalAlpha*=.5+.5*Math.sin(r.time*.83);liteDent(c,film,b,bh,r.dents);c.restore()
 }
 drawExhaust(c,v.outlets.hero,-b/2,-bh,b,bh,r,r.time);c.restore();
 if(r.sliding||(r.dirt||r.surface)&&r.v>5)for(let j=0;j<14;j++){
   const k=wrap(j*.271+r.time*1.8,1);
   c.globalAlpha=1-k;glow(c,w*.5+(j%2?1:-1)*b*(.36+k*.32),h*.84-b*k*.21,b*(.12+k*.31),r.dirt||r.surface?'#be935e85':'#f8f6ff96')
 }
 c.globalAlpha=1
}

function prepareLiteTown(v,r){
 globalThis.voltMaxSize=4096;
 v.liteGlass??=[];
 for(let i=0;i<4;i++)if(!v.liteGlass[i]){
   const layer=canvas(256,256);layer.drawImage(portFacade(i),0,0,256,256);v.liteGlass[i]=layer.canvas
 }
 // Spatial index for static objects. Projection and culling can skip whole blocks.
 const data=r.region;
 if(!data.sectors){
   const sectors=new Map();
   for(const [kind,list] of [[1,data.trees],[2,data.lamps],[7,data.signals],[9,data.rails]])for(const a of list){
     const key=Math.floor(a.x/160)*1000+Math.floor(a.z/160);
     if(!sectors.has(key))sectors.set(key,[]);
     sectors.get(key).push([kind,a])
   }
   data.sectors=sectors
 }
}
function liteVehicle(c,a,at,x,z,time){
 const m=streetSpecs[a.id-20],L=m[8],W=m[9],B=m[10],H=m[11];
 const sn=Math.sin(a.head),cs=Math.cos(a.head),e=altitude(a.px,a.pz);
 const side=(x-a.px)*cs+(z-a.pz)*sn>0?1:-1,end=(x-a.px)*sn-(z-a.pz)*cs>0?-1:1;
 const police=a.law||a.watch;
 const P=(u,y,v)=>{
   if(a.dents){
     const end=a.dents[v<0?0:2]*easeHill((Math.abs(v)/L-.44)*1.84);
     const door=a.dents[u>0?1:3]*Math.exp(-v*v);
     v*=1-.229*end;u*=1-door*.36;y+=end*.16*Math.cos(u*6)+door*.1
   }
   return at(a.px+cs*u-sn*v,a.pz+sn*u+cs*v,e+y)
 };
 function face(col,...p){polygon(c,p.flatMap(u=>u.slice(0,2)),col)}
 const color=police?'#132842':m[2],body=police?'#c3d6e5':color;
 const p=P(0,0,0);
 c.fillStyle='#06132291';c.beginPath();c.ellipse(p[0],p[1],1.53*p[2],.239*p[2],0,0,tau);c.fill();
 const s=side*W,l=end*L,wind=-1.05,roof=m[13],A=H-.028;
 face(color,P(-W,B,l),P(W,B,l),P(W,B,-l),P(-W,B,-l));
 for(const d of [1,-1]){
   face(body,P(s,.173,l*d),P(s,B,l*d),P(s,B,0),P(s,.173,0));
   if(police)face('#255ba9',P(s,.52,l*d),P(s,.642,l*d),P(s,.642,0),P(s,.52,0))
 }
 face('#11293c',P(s*.98,B,wind),P(s*.8,A,-.33),P(s*.8,A,roof),P(s*.98,B,Math.min(L,roof+.66)));
 const front=end<0?wind:Math.min(L,roof+.66),top=end<0?-.33:roof;
 face('#284456',P(-W*.98,B,front),P(-W*.8,A,top),P(W*.8,A,top),P(W*.98,B,front));
 face(color,P(-W*.8,A,-.33),P(W*.8,A,-.33),P(W*.8,A,roof),P(-W*.8,A,roof));
 face(color,P(-W,.177,l),P(-W,B,l),P(W,B,l),P(W,.177,l));
 face('#0e1821',P(-W,.177,l),P(-W,B*.56,l),P(W,B*.56,l),P(W,.177,l));
 for(const d of [-1,1]){
   face(end>0?a.brake?'#ff3e1a':'#ae2133':'#ffffde',P(W*.47*d,B*.69,l),P(W*.47*d,B*.821,l),P(W*.924*d,B*.849,l),P(W*.924*d,B*.706,l));
   const u=P(s,.32,d*m[12]);c.fillStyle='#10161d';c.beginPath();c.ellipse(u[0],u[1],.264*u[2],.362*u[2],0,0,tau);c.fill();
   c.fillStyle='#77818b';c.beginPath();c.arc(u[0],u[1],.131*u[2],0,tau);c.fill();
   if(a.armored){
     face('#2d3b49',P(s,.25,0),P(s,.76,0),P(s,.76,d),P(s,.25,d));
     face('#252d3b',P(-W,.24,l),P(-W,.47,l),P(W,.47,l),P(W,.24,l))
   }
   if(police){
     const b=P(d*.245,H+.053,0),q=b[2],lit=(Math.floor(time*7)%2?1:-1)===d;
     c.fillStyle=d<0?'#ff1635':'#339cff';c.fillRect(b[0]-q*.23,b[1]-.12*q,.46*q,.155*q);
     if(lit&&a.law)glow(c,b[0],b[1],q*.7,d<0?'#ff2849ba':'#1f87ffca')
   }
 }
}
// Cache the folded silhouette between contacts. The wheel edges stay
// grounded while the bumper and the boot collapse towards the cabin.
const foldedBody=new WeakMap();
function liteDent(c,img,b,h,D){
 if(!D?.some(Boolean)){c.drawImage(img,-b/2,-h,b,h);return}
 const hash=D.join('/');
 let cached=foldedBody.get(img);
 if(cached?.hash!==hash){
   const [front,right,rear,left]=D,w=img.width,hi=img.height,layer=canvas(w,hi);
   // Light dents move the silhouette by only a few pixels. Limit the
   // number of source copies on browsers without GPU-backed bitmaps.
   const step=Math.max(2,Math.ceil(w/(42+318*Math.max(...D))));
   for(let j=0;j<w;j+=step){
     const u=j/w,t=(u-.5)*2,side=t>0?right:left;
     const fold=.5+.5*Math.sin(19*t+2*Math.sin(11*t));
     const hit=side*Math.pow(Math.abs(t),3),trunk=rear*Math.exp(-t*t*3);
     const dent=hit*(.093+.021*fold),x=j-Math.sign(t)*w*dent;
     const top=hi*(front*.119*(1-.65*t*t)+.079*dent+.026*trunk*fold);
     const bottom=hi*(1-trunk*(.185+fold*.031)-hit*.049);
     layer.drawImage(img,j,0,step,hi,x,top,step+.9,bottom-top);
   }
   layer.globalCompositeOperation='source-atop';
   const mark=(x,y,k,q)=>{
     if(!k)return;
     layer.save();layer.translate(x*w,y*hi);layer.scale(w*q,hi*.27);
     layer.globalAlpha=k;
     const shade=layer.createRadialGradient(0,0,.03,0,0,1);
     shade.addColorStop(0,'#000713a1');shade.addColorStop(.53,'#0c182b59');shade.addColorStop(.78,'#f3ffff24');shade.addColorStop(1,'#0c172800');
     layer.fillStyle=shade;layer.fillRect(-1,-1,2,2);layer.restore()
   };
   mark(.5,.662,rear,.27);mark(.159,.523,left,.155);mark(.841,.523,right,.155);mark(.5,.213,front,.18);
   cached={hash,image:layer.canvas};foldedBody.set(img,cached)
 }
 c.drawImage(cached.image,-b/2,-h,b,h)
}
