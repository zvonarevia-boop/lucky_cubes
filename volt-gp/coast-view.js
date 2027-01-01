'use strict';
// Shared facade maps for the 3D city and the low-power projection.
const portWindows=[];
function portFacade(kind){
 if(portWindows[kind])return portWindows[kind];
 const c=canvas(1024,1024),rnd=randomSource(5623+kind);
 const stone=['#354c5a','#dcc9ab','#f5e5d0','#bfa096'][kind];
 c.fillStyle=stone;c.fillRect(0,0,1024,1024);
 const glass=grad(c,0,0,0,1024,'#acc4d3','#52849c','#24394b');
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=i*128,y=j*128,k=kind?18:2;
   c.fillStyle='#19253288';c.fillRect(x+k-3,y+k-5,128-2*k+9,128-2*k+7);
   c.fillStyle=rnd()<.086?'#ffcd90':glass;c.fillRect(x+k,y+k,128-2*k,128-2*k);
   c.fillStyle='rgba(12,26,38,'+rnd()*.47+')';c.fillRect(x+k,y+k,128-2*k,128-2*k);
   c.fillStyle='#eefbff50';c.fillRect(x+63,y+k,3,128-k*2);c.fillRect(x+k,y+32,128-k*2,2);
   if(rnd()<.41){c.fillStyle='#dee5ded0';c.fillRect(x+k,y+k,128-2*k,Math.floor(rnd()*52))}
   c.fillStyle='#18252e9c';c.fillRect(x,y+124,128,4);
   if(kind===1||kind===3){
     c.fillStyle='#27313c';c.fillRect(x+6,y+85,116,4);
     for(let q=12;q<126;q+=9)c.fillRect(x+q,y+88,2,27);
     c.fillStyle='#faf0de';c.fillRect(x,y+115,128,7)
   }
 }
 portWindows[kind]=c.canvas;return c.canvas
}
function portBanner(i){
 const c=canvas(768,110);c.fillStyle=['#113350','#db402c','#093e41','#292535'][i];c.fillRect(0,0,768,110);
 c.fillStyle='#fff4dc';c.font='bold 56px Arial,sans-serif';c.textAlign='center';
 c.fillText(['P O R T O   •   V E N T O','VOLT    /    MOTORSPORT','CAFFÈ   DEL   MARE','G R A N D    H O T E L'][i],384,76,705);
 c.fillStyle='#ffb454';c.fillRect(0,0,768,5);c.fillRect(0,105,768,5);return c.canvas
}
function buildCoast(view,r){
 const root=new T.Group(),data=r.region,rnd=randomSource(857);
 const fine=view.detail>0,ultra=view.detail>=2;
 const mesh=(g,m)=>{const a=new T.Mesh(g,m);root.add(a);return a};
 const skyGeo=new T.CylinderGeometry(2940,2940,3000,192,1,true),uv=skyGeo.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setX(j,.742-uv.getX(j));
 const sky=mesh(skyGeo,new T.MeshBasicMaterial({map:view.sky.material.map.clone(),fog:false,depthWrite:false,side:T.BackSide}));
 sky.renderOrder=-2;
 // Mesh strips are split across tiles. Only the visible section of the
 // valley, including its slopes and occluding ridges, is sent to the GPU.
 const tint=new T.Color(),paint=new T.Color(),grass=canvas(512,512);
 grass.fillStyle='#e2e1cd';grass.fillRect(0,0,512,512);
 for(let i=0;i<38000;i++){
   grass.fillStyle=i%3?'#646e5b47':'#fffcef85';grass.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*6)
 }
 const landMat=new T.MeshLambertMaterial({vertexColors:true,map:texture(grass.canvas),side:T.DoubleSide});
 const sand=new T.Color('#d7ba87'),stone=new T.Color('#93877b'),snow=new T.Color('#fbfdff');
 for(let i=-6;i<6;i++)for(let j=-5;j<3;j++){
   const outer=i< -4||i>=4||j< -3,steps=outer?31:84;
   const g=new T.PlaneGeometry(840,840,steps,steps).rotateX(-Math.PI/2),p=g.attributes.position,uv=g.attributes.uv;
   const rgb=new Float32Array(p.count*3);
   for(let k=0;k<p.count;k++){
     const x=p.getX(k)+840*i+420,z=p.getZ(k)+840*j+420,h=altitude(x,z);
     p.setXYZ(k,x,h-.14,z);uv.setXY(k,x/13,z/13);
     tint.set('#809249');paint.set('#abb36d');
     tint.lerp(paint,clamp(.42+.22*Math.sin(x*.027+Math.sin(z*.01)*1.8)+.26*Math.cos(.03*z)+.27*rnd(),0,1));
     if(x>-1820&&x< -340&&Math.abs(z)<740)tint.set('#999d99');
     tint.lerp(sand,easeHill((z-2180+rnd()*36)/110));
     tint.lerp(stone,easeHill((h-160+rnd()*44)/220)).lerp(snow,easeHill((h-430+rnd()*100)/150));
     tint.multiplyScalar(.82+rnd()*.23);tint.toArray(rgb,k*3)
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3));g.computeVertexNormals();
   mesh(g,landMat).receiveShadow=true
 }
 const water=mesh(new T.PlaneGeometry(11600,4900).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x168998,metalness:.27,roughness:.2}));
 water.position.set(0,-4.2,4780);
 const waves={value:0};
 water.material.onBeforeCompile=s=>{
   s.uniforms.swell=waves;
   s.fragmentShader='uniform float swell;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 sea=vViewPosition.xz;
   normal=normalize(normal+vec3(.04*sin(sea.x*2.7+sea.y*2.+swell),.015,.08*cos(sea.y*6.1+sin(sea.x*.37+swell)*2.1+swell*2.)));
   `)
 };
 const roadMap=texture(asphalt()),matRoad=new T.MeshStandardMaterial({map:roadMap,roughness:.81,side:T.DoubleSide,metalness:.04,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
 const stripe=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const batch=()=>({p:[],uv:[],rgb:[],ix:[]});
 function quad(q,a,b,c,d,color,u=0,v=1,s=0,t=1){
   const j=q.p.length/3;
   q.p.push(...a,...b,...c,...d);q.ix.push(j,j+1,j+2,j,j+2,j+3);q.uv.push(u,s,v,s,v,t,u,t);
   if(color){tint.set(color);for(let n=0;n<4;n++)q.rgb.push(tint.r,tint.g,tint.b)}
 }
 function end(q,m){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setIndex(q.ix);
   g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));
   if(q.rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(q.rgb,3));
   g.computeVertexNormals();const obj=mesh(g,m);obj.receiveShadow=true;return obj
 }
 function pt(a,d,h=0){
   const x=a.x+a.rx*d,z=a.z+a.rz*d;
   return [x,altitude(x,z)+h,z]
 }
 function strip(q,a,b,l,h,y,col,scale=18){
   quad(q,pt(a,l,y),pt(a,h,y),pt(b,h,y),pt(b,l,y),col,l/scale+.5,h/scale+.5,a.dist/scale,b.dist/scale)
 }
 const basics=[],build=[],awnings=[],pines=[];
 const box=(x,y,z,w,h,d,c,rot=0)=>basics.push({x,y,z,w,h,d,c,rot});
 const crossroads=p=>Math.abs(wrap(p.x+1200,240)-120)<17&&Math.abs(wrap(p.z+120,240)-120)<17;
 for(const {ps,width:w,city} of data.roads){
   let q=batch(),b=batch();
   for(let j=1;j<ps.length;j++){
     const a=ps[j-1],p=ps[j];
     strip(q,a,p,-w,0,0,null,w*2);strip(q,a,p,0,w,0,null,w*2);
     if(!data.plaza(p.x,p.z)&&(!city||!crossroads(a)&&!crossroads(p))){
       for(const d of [-1,1]){
         strip(b,a,p,(w-.43)*d,(w-.23)*d,.021,'#f8f6df');
         strip(b,a,p,.07*d,.19*d,.02,city?'#efc173':'#f5ecd4');
         if(j%2)strip(b,a,p,(w*.48-.085)*d,(w*.48+.085)*d,.024,'#fcfcf6');
         if(city){
           strip(b,a,p,w*d,(w+8)*d,.113,'#aaa9a1');
           strip(b,a,p,w*d,(w+.35)*d,.128,'#f1e7ce')
         }else if(j%5===0){
           const [x,y,z]=pt(p,(w+1.25)*d);
           box(x,y+.44,z,.18,.94,.18,0xe8e8dc);box(x,y+.78,z,.19,.15,.19,0xe34c21)
         }
       }
     }
     if(city&&j%40===4){
       const mid=ps[j-1];
       for(let s=-w+1;s<w-1;s+=1.2)strip(b,mid,p,s,s+.62,.022,'#f5f2e7')
     }
     if(j===ps.length-1||j%155===0){if(q.p.length)end(q,matRoad);if(b.p.length)end(b,stripe);q=batch();b=batch()}
   }
 }
 for(const [x,z,w,d] of [[-1080,0,184,184],[-360,1150,470,270]]){
   const ground=mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),matRoad);
   ground.position.set(x,.012,z);const u=ground.geometry.attributes.uv;
   for(let j=0;j<4;j++)u.setXY(j,u.getX(j)*w/23,u.getY(j)*d/23)
 }
 const worn=batch();
 for(const x of [-500,-360,-220])for(let i=0;i<9;i++){
   const rad=23+rnd()*35,ox=x+rnd()*6-3,oz=1150+rnd()*14-7;
   const point=(a,d)=>[ox+Math.cos(a)*(rad+d),.032,oz+Math.sin(a)*(rad+d)];
   for(let a=0;a<tau*(.67+rnd()*.33);a+=.12)quad(worn,point(a,0),point(a,.43),point(a+.12,.43),point(a+.12,0),'#292e31')
 }
 end(worn,stripe);
 // Glass towers, parapets, terraces, mechanical penthouses and shop fascias.
 for(const b of data.houses){
   const {x,z,w,d,h,kind}=b;
   build.push({x,y:h*.5-.17,z,w,h:h+.34,d,kind,c:kind?0xffffff:0xc2e4ff});
   box(x,h,z,w+1,.75,d+1,0xddd8c9);box(x,h+1.46,z,w*.46,2.4,d*.51,0x868e93);
   box(x,2.07,z,w+.95,4.2,d+.95,0x263443);
   if(kind===0){
     box(x,h+5,z,w*.22,10,d*.24,0x273b4b);box(x,h+13,z,.44,21,.44,0xd3d9db);
     for(const side of [-1,1])box(x+side*w*.49,h*.51,z,1.3,h,d+.72,0xaab7be)
   }else if(kind===1)for(let y=6;y<h;y+=4.5)box(x,y,z,w+1.6,.33,d+1.6,0xe9ddd2);
   for(const side of [-1,1]){
     awnings.push({x,y:4.15,z:z+side*(d*.5+.81),w:w*.69,h:2.6,d:.75,c:0xffffff,kind:Math.floor(rnd()*4)});
     box(x+side*(w*.5+.35),4,z,1,1.12,d+.27,0xd4563d)
   }
 }
 for(const p of data.lamps){
   box(p.x,4.7,p.z,.18,9.4,.18,0x455362);
   const dx=Math.cos(p.yaw),dz=Math.sin(p.yaw);
   box(p.x-1.6*dx,9.3,p.z-1.6*dz,3.4,.16,.17,0x525b65,-p.yaw);
   box(p.x-3*dx,9.26,p.z-3*dz,1.35,.2,.39,0xffefc6,-p.yaw)
 }
 const ob=new T.Object3D();
 function instances(ar,g,mat,cast=false){
   const m=new T.InstancedMesh(g,mat,ar.length);
   for(let i=0;i<ar.length;i++){
     const a=ar[i];ob.position.set(a.x,a.y,a.z);ob.rotation.set(0,a.rot||0,0);ob.scale.set(a.w,a.h,a.d);ob.updateMatrix();m.setMatrixAt(i,ob.matrix);
     if(a.c)m.setColorAt(i,tint.set(a.c))
   }
   m.castShadow=cast;m.receiveShadow=true;root.add(m);return m
 }
 for(let k=0;k<4;k++){
   const map=texture(portFacade(k));
   const mat=new T.MeshStandardMaterial({map,metalness:k?.12:.49,roughness:k?.61:.24});
   mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
     vMapUv*=vec2(1.45,max(1.,floor(length(instanceMatrix[1].xyz)/28.+.5)));
   `)};
   instances(build.filter(b=>b.kind===k),new T.BoxGeometry(),mat,true);
   instances(awnings.filter(b=>b.kind===k),new T.BoxGeometry(),new T.MeshBasicMaterial({map:texture(portBanner(k))}))
 }
 // High and low districts have distinct silhouettes when seen from afar.
 function tower(x,z,height,radius,color,top=radius){
   const b=mesh(new T.CylinderGeometry(top,radius,height,32),new T.MeshStandardMaterial({color,roughness:.57}));
   b.position.set(x,altitude(x,z)+height*.5-.1,z);return b
 }
 const turbines=[];
 for(const a of data.wind){
   const {x,z}=a,pole=tower(x,z,62,2.32,0xf2eee3,1),turbine=new T.Group();root.add(turbine);
   turbine.position.set(x,pole.position.y+30,z+2);
   for(let j=0;j<3;j++){
     const blade=new T.Mesh(new T.CylinderGeometry(.13,1.35,27,6).translate(0,13,0),pole.material);
     blade.rotation.z=j*tau/3;turbine.add(blade)
   }
   turbines.push(turbine)
 }
 const beacon=tower(-2220,2205,32,5,0xfff0ce,3);
 for(let i=0;i<3;i++)tower(-2220,2205,4,4.9-i*.65,0xdd3429,4.65-i*.65).position.y=beacon.position.y-8+i*9;
 tower(-2220,2205,1.3,5,0x243546).position.y=beacon.position.y+16;
 tower(-2220,2205,5,2.7,0xffde90).position.y=beacon.position.y+19;
 tower(-2220,2205,4,4,0xc33629,.2).position.y=beacon.position.y+23;
 const lab=tower(2800,470,24,27,0xe8e2d9);
 const dome=mesh(new T.SphereGeometry(26,42,20),new T.MeshStandardMaterial({metalness:.53,roughness:.32,color:0xbad1d9}));
 dome.position.copy(lab.position);dome.position.y+=11;
 box(2800,dome.position.y+13,470,6,27,44,0x1e2c36);
 for(let i=0;i<48;i++){
   const x=-580+i*9.3;
   for(const z of [1015,1285])box(x,.5,z,8.9,1,1,i%2?0xe22e36:0xeeeeee)
 }
 const split=new Map();
 for(const b of basics){
   const id=Math.floor(b.x/660)*100+Math.floor(b.z/660);
   if(!split.has(id))split.set(id,[]);
   split.get(id).push(b)
 }
 const frameMat=new T.MeshLambertMaterial(),cube=new T.BoxGeometry();
 for(const ar of split.values())instances(ar,cube,frameMat,true);
 // The entire forest is resident. Local detailed meshes overlay the distant
 // crossed foliage, with no asset requests as the player changes district.
 const pineAtlas=texture(treePortrait(circuits[0],0));
 const treeMat=new T.MeshBasicMaterial({map:pineAtlas,side:T.DoubleSide,alphaTest:.49});
 const tg=new T.BufferGeometry(),pts=[],tex=[],ids=[];
 for(let side=0;side<2;side++){
   for(const a of [-.39,.39])for(const h of [0,1.08]){
     pts.push(side?a:0,h,side?0:a);tex.push(a<0?0:1,h?1:0)
   }
   const k=side*4;ids.push(k,k+1,k+3,k,k+3,k+2)
 }
 tg.setAttribute('position',new T.Float32BufferAttribute(pts,3));tg.setAttribute('uv',new T.Float32BufferAttribute(tex,2));tg.setIndex(ids);
 for(const a of data.trees)pines.push({x:a.x,y:a.base-.24,z:a.z,w:a.h,h:a.h,d:a.h,rot:a.rot});
 instances(pines,tg,treeMat,false);
 const {positions,colours}=treeShape(circuits[0],fine?1:0,1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(positions,3));
 g.setAttribute('color',new T.BufferAttribute(Float32Array.from(colours,x=>(x/255)**2.2),3));
 const local=instances(pines.slice(0,ultra?115:56),g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),true);
 local.frustumCulled=false;local.count=0;
 const spot=new T.SpotLight(0xfff4dd,0,80,.48,.66,1.4);root.add(spot,spot.target);
 const tracks=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0x1e2025,transparent:true,opacity:.76,depthWrite:false}),360);
 tracks.frustumCulled=false;tracks.count=0;root.add(tracks);
 const smoke=canvas(128,128);glow(smoke,64,64,63,'#e1e6e9cf');
 const steam=Array.from({length:26},()=>{
   const p=new T.Sprite(new T.SpriteMaterial({map:texture(smoke.canvas),transparent:true,depthWrite:false}));
   root.add(p);p.visible=false;return p
 });
 let tx=-5e4,tz=0,wheel=0,last=0;
 root.userData.update=(r,cam)=>{
   sky.position.copy(cam.position);sky.position.y+=914;waves.value=r.time;
   if((r.px-tx)**2+(r.pz-tz)**2>100){
     tx=r.px;tz=r.pz;local.count=0;
     for(const a of pines)if((a.x-tx)**2+(a.z-tz)**2<(ultra?104:75)**2&&local.count<local.instanceMatrix.count){
       ob.position.set(a.x,a.y,a.z);ob.rotation.set(0,a.rot,0);ob.scale.setScalar(a.h);ob.updateMatrix();local.setMatrixAt(local.count++,ob.matrix)
     }
     local.instanceMatrix.needsUpdate=true
   }
   for(const g of turbines)g.rotation.z=r.time*.66;
   const sn=Math.sin(r.head),cs=Math.cos(r.head);
   spot.intensity=r.lights||r.fogs?360:0;spot.angle=r.fogs?.69:.408;spot.color.set(r.fogs?0xffdc7c:0xedf6ff);
   spot.position.set(r.px+sn*2.45,r.y+.69,r.pz-cs*2.45);
   const sx=r.px+sn*16,sz=r.pz-cs*16;
   spot.target.position.set(sx,altitude(sx,sz)-.48,sz);
   if(r.sliding&&r.time-last>.031){
     last=r.time;
     for(const d of [-1,1]){
       const x=r.px-sn*1.52+d*.81*cs,z=r.pz+cs*1.52+d*.81*sn;
       ob.position.set(x,altitude(x,z)+.049,z);ob.rotation.set(0,-r.head-r.slip,0);ob.scale.set(.26,.008,Math.max(1.38,r.v*.058));ob.updateMatrix();
       tracks.setMatrixAt(wheel++%360,ob.matrix);tracks.count=Math.min(wheel,360);tracks.instanceMatrix.needsUpdate=true;
       const s=steam[wheel%steam.length];s.position.copy(ob.position);s.userData.born=r.time
     }
   }
   for(const s of steam){
     const t=r.time-s.userData.born;
     s.visible=t<.69;
     if(s.visible){s.material.opacity=.67-t*.94;s.scale.setScalar(.78+t*3.4);s.position.y=altitude(s.position.x,s.position.z)+.37+t*1.6}
   }
 };
 return root
}
function enterCoast(v,r){
 if(!v.renderer)return;
 const root=v.root;
 v.world.visible=false;
 v.land=buildCoast(v,r);root.add(v.land);
 root.fog=new T.FogExp2('#bfd5df',.00075);root.background.set('#bad7e5');
 v.cam.far=4200;v.sun.color.set(0xffead2);v.sun.intensity=2.38;v.hemi.intensity=1.48;
 Object.assign(v.sun.shadow.camera,{left:-46,right:46,bottom:-46,top:46,near:1,far:235});
 v.sun.shadow.camera.updateProjectionMatrix();v.sun.shadow.normalBias=.036;
 v.probeTime=-1;v.probeSide=0;v.probeAt=null
}
function exitCoast(v){
 if(!v.land)return;
 free(v.land);v.land=null;v.world.visible=true;v.hero.rotation.set(0,0,0,'XYZ');
 v.cam.far=1500;v.root.fog=new T.FogExp2(v.tr.haze,v.tr.fog);v.root.background.set(v.tr.haze);
 v.sun.color.set(v.tr.sun);v.sun.intensity=2.28*v.tr.light;v.hemi.intensity=1.28*v.tr.light;
 Object.assign(v.sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:1,far:65});
 v.sun.shadow.camera.updateProjectionMatrix();v.sun.shadow.normalBias=.012;
 v.probeTime=-1;v.probeSide=0;v.probeAt=null
}
function portPose(car,o,brake,time){
 const sn=Math.sin(o.head),cs=Math.cos(o.head),e=o.px,n=o.pz,h=altitude(e,n);
 const pitch=Math.atan((altitude(e+sn*1.6,n-cs*1.6)-altitude(e-sn*1.6,n+cs*1.6))/3.2);
 const bank=Math.atan((altitude(e+cs,n+sn)-altitude(e-cs,n-sn))/2);
 car.visible=true;car.position.set(e,h+.028,n);
 car.rotation.set(pitch,-o.head,bank-(o.steer||0)*.011,'YXZ');
 car.userData.puff?.(time,o);car.userData.brake.emissiveIntensity=brake||o.hand?5:.45;
 car.userData.lamp.emissiveIntensity=o.lights?4:0;car.userData.fogLamp.emissiveIntensity=o.fogs?4:0;
 for(const w of car.userData.wheels){
   w.rotation.order='YXZ';w.rotation.x=-o.s/.36;
   if(w.position.z<0)w.rotation.y=-(o.steer||0)*.29-(o.slip||0)*.62
 }
 return pitch
}
function coastDrive(v,r,brake,high){
 if(!v.renderer){coastLite(v,r,brake,high);return}
 const c=v.cam,inside=high==='seat',far=high===true||c.aspect<1;
 filmClock.value=r.time;
 const pitch=portPose(v.hero,r,brake,r.time);
 r.bots.forEach((o,i)=>{
   const car=v.rivals[i];
   car.visible=!o.dnf&&Math.hypot(o.px-r.px,o.pz-r.pz)<950;
   if(car.visible)portPose(car,o,o.brake,r.time)
 });
 const dist=(far?10.3:6.42)+r.v*.006,yaw=r.head+(inside?0:r.slip*.68);
 const sn=Math.sin(yaw),cs=Math.cos(yaw);
 c.clearViewOffset();c.fov=(inside?71:far?56:53)+r.v*.066+(r.boosting?5:0);
 c.near=inside?r.id===17?1.19:r.id===8?.54:.65:.09;
 const x=r.px-dist*sn,z=r.pz+dist*cs;
 if(inside)c.position.set(r.px,r.y+cockpits[r.id][0],r.pz);
 else c.position.set(x,Math.max(altitude(x,z)+1.2,r.y+(far?3.7:2.33)-Math.sin(pitch)*dist),z);
 c.rotation.set(pitch-(inside?.112:far?.211:.163),-yaw,-r.steer*r.v*.00034,'YXZ');
 c.updateProjectionMatrix();
 v.sun.target.position.copy(v.hero.position);
 v.sun.position.set(r.px+68,r.y+87,r.pz+49);
 v.land.userData.update(r,c);
 v.cameraMode=high;
 studioReflections(v,r.time);
 v.renderer.render(v.root,c);
 if(inside)rearCameras(v,r,v.hero.position)
}
