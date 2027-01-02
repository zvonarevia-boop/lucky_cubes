'use strict';
// Shared facade maps for the 3D city and the low-power projection.
const portWindows=[];
function portFacade(kind,res=1024){
 const key=kind+":"+res;
 if(portWindows[key])return portWindows[key];
 const c=canvas(res,res),rnd=randomSource(5623+kind);
 c.scale(res/1024,res/1024);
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
   if(res>1024){
     c.fillStyle='#badff21e';c.beginPath();c.moveTo(x+k,y+k);c.lineTo(x+95,y+k);c.lineTo(x+k,y+100);c.fill();
     for(let q=1;q<=4;q++){
       c.fillStyle=q%2?'#ffffff19':'#050c190d';c.fillRect(x+k,y+k+q*1.1,128-2*k,.61)
     }
     if(kind===2){c.fillStyle='#604b3966';c.fillRect(x+5,y+22,9,91);c.fillRect(x+114,y+22,9,91)}
   }
   if(kind===1||kind===3){
     c.fillStyle='#27313c';c.fillRect(x+6,y+85,116,4);
     for(let q=12;q<126;q+=9)c.fillRect(x+q,y+88,2,27);
     c.fillStyle='#faf0de';c.fillRect(x,y+115,128,7)
   }
 }
 portWindows[key]=c.canvas;return c.canvas
}
function portBanner(i){
 const c=canvas(768,110);c.fillStyle=['#113350','#db402c','#093e41','#292535'][i];c.fillRect(0,0,768,110);
 c.fillStyle='#fff4dc';c.font='bold 56px Arial,sans-serif';c.textAlign='center';
 c.fillText(['P O R T O   •   V E N T O','VOLT    /    MOTORSPORT','CAFFÈ   DEL   MARE','G R A N D    H O T E L'][i],384,76,705);
 c.fillStyle='#ffb454';c.fillRect(0,0,768,5);c.fillRect(0,105,768,5);return c.canvas
}
function buildCoast(view,r){
 const root=new T.Group(),data=r.region,rnd=randomSource(857);
 const fine=view.detail>0,ultra=view.detail>=2,big=ultra&&view.maxTexture>=8192&&view.renderer?.capabilities?.isWebGL2&&view.paintScale===8;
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
 const roadMap=big?stoneMap():texture(asphalt()),matRoad=new T.MeshStandardMaterial({map:roadMap,bumpMap:fine?roadMap:null,bumpScale:ultra?.026:.009,roughness:.81,side:T.DoubleSide,metalness:.04,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
 if(big)matRoad.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`float grain=texture2D(map,vMapUv).r;
      diffuseColor.rgb*=vec3(.92,.97,1.05)*pow(grain,2.1);`)
 };
 const dirtMats={};
 for(const [surface,tone] of [['mud',0x945c35],['gravel',0xc7ab85]]){
   const m=matRoad.clone();m.onBeforeCompile=matRoad.onBeforeCompile;
   m.color.set(tone).multiplyScalar(3.2);m.roughness=surface==='mud'?.51:.94;
   m.bumpScale=ultra?.093:.047;dirtMats[surface]=m
 }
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
 buildTraps(root,data,box);
 const crossroads=p=>Math.abs(wrap(p.x+1200,240)-120)<17&&Math.abs(wrap(p.z+120,240)-120)<17;
 for(const {ps,width:w,city,name} of data.roads){
   const surface=roadSurface(name);
   let q=batch(),b=batch();
   for(let j=1;j<ps.length;j++){
     const a=ps[j-1],p=ps[j];
     strip(q,a,p,-w,0,0,null,w*2);strip(q,a,p,0,w,0,null,w*2);
     if(surface){
       for(const d of [-1,1]){
         strip(b,a,p,(w*.41-.15)*d,(w*.41+.14)*d,.018,surface==='mud'?'#543624':'#776954');
         if(j%3)strip(b,a,p,(w*.63-.09)*d,(w*.63+.11)*d,.019,surface==='mud'?'#684831':'#847257')
       }
     }else if(!data.plaza(p.x,p.z)&&(!city||!crossroads(a)&&!crossroads(p))){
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
     if(j===ps.length-1||j%155===0){if(q.p.length)end(q,dirtMats[surface]||matRoad);if(b.p.length)end(b,stripe);q=batch();b=batch()}
   }
 }
 for(const [x,z,w,d] of [[-1080,0,184,184],[-360,1150,470,270]]){
   const ground=mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),matRoad);
   ground.position.set(x,.012,z);const u=ground.geometry.attributes.uv;
   for(let j=0;j<4;j++)u.setXY(j,u.getX(j)*w/23,u.getY(j)*d/23)
 }
 for(const [,x,z,w,d] of driftLots){
   const area=batch();
   const loc=(u,v,h)=>[u,altitude(u,v)+h,v];
   for(let i=-w;i<w;i+=7)for(let j=-d;j<d;j+=7){
     const u=x+i,v=z+j,U=x+Math.min(i+7,w),V=z+Math.min(j+7,d);
     quad(area,loc(u,v,.027),loc(U,v,.027),loc(U,V,.027),loc(u,V,.027),null,u/21,U/21,v/21,V/21)
   }
   end(area,matRoad);
   for(const side of [-1,1])for(let i=-6;i<=6;i++){
     const a=x+i*(w-8)/6,b=z+side*d;
     box(a,altitude(a,b)+.44,b,(w-8)/6-.17,.9,.72,i%2?0xef553c:0xf6e9cc)
   }
 }
 const worn=batch();
 for(const [,x,z,w,d] of driftLots){
   for(const off of [-1,1])for(const rad of [21,29,30.6,33,38]){
     function point(a,b){const u=x+off*w*.4+Math.sin(a)*(rad+b),v=z+Math.cos(a)*(rad+b);return [u,altitude(u,v)+.071,v]}
     for(let j=0;j<68;j++){const a=j*tau/68;quad(worn,point(a,0),point(a,.358),point(a+.095,.358),point(a+.095,0),j%9?'#353943':'#9b9ba0')}
   }
 }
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
     for(let j=1;j<=3;j++)box(x,h+j*6,z,w*(1-.15*j),6.1,d*(1-.17*j),[0,0x597c91,0x254557,0x45728b][j]);
     if(fine)for(const dX of [-.35,-.18,.18,.35])box(x+dX*w,h*.5,z,.44,h,d+.78,0xb2cbd5);
   }
   if(kind===2){
     box(x,h+1.86,z,w+.45,1.3,d+.5,0xa3593b);
     for(const k of [-1,1])box(x+k*w*.24,h+2.86,z,w*.5,1.9,d*.91,0xc3764b)
   }
   if(kind===3&&fine){
     for(const side of [-1,1])for(let j=7;j<h;j+=5){
       box(x,j,z+side*d*.5,w*.9,.38,3.8,0xe5ddd7);
       box(x,j+.66,z+side*(d*.5+1.88),w*.9,.987,.096,0x455b68)
     }
   }
   if(kind===0){
     box(x,h+5,z,w*.22,10,d*.24,0x273b4b);box(x,h+13,z,.44,21,.44,0xd3d9db);
     for(const side of [-1,1])box(x+side*w*.49,h*.51,z,1.3,h,d+.72,0xaab7be)
   }else if(kind===1)for(let y=6;y<h;y+=4.5)box(x,y,z,w+1.6,.33,d+1.6,0xe9ddd2);
   for(const side of [-1,1]){
     awnings.push({x,y:4.15,z:z+side*(d*.5+.81),w:w*.69,h:2.6,d:.75,c:0xffffff,kind:Math.floor(rnd()*4)});
     box(x+side*(w*.5+.35),4,z,1,1.12,d+.27,0xd4563d)
   }
 }
 for(const a of data.rails){
   const x=a.x+a.dx/2,z=a.z+a.dz/2;
   box(x,altitude(x,z)+.72,z,.205,.44,Math.hypot(a.dx,a.dz)+.12,0xa3b2ba,Math.atan2(a.dx,a.dz));
   box(a.x,altitude(a.x,a.z)+.402,a.z,.155,.83,.155,0x46525b)
 }
 // Street-level showroom at the marked stop.
 box(-1100,2.7,583,4,5.4,28,0x142737);
 box(-1097.9,5.45,583,.45,.18,29,0x23edda);
 const board=canvas(1024,128);board.fillStyle='#0a1c2a';board.fillRect(0,0,1024,128);
 board.fillStyle='#83fff0';board.font='bold 80px Arial';board.textAlign='center';board.fillText('VOLT    /    АВТОСАЛОН',512,95,962);
 const banner=mesh(new T.PlaneGeometry(24,3),new T.MeshBasicMaterial({map:texture(board.canvas)}));
 banner.position.set(-1097.91,3.12,583);banner.rotation.y=Math.PI/2;
 for(const p of data.signals){
   const {x,z,axis}=p;
   box(x,2.72,z,.126,5.44,.126,0x344452);box(x,4.64,z,axis?.34:.692,1.88,axis?.692:.34,0x161e29)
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
 const tile=big?2048:view.maxTexture>=4096?1024:Math.min(1024,(view.maxTexture||4096)/4);
 const sheet=canvas(tile*4,tile);
 for(let i=0;i<4;i++)sheet.drawImage(portFacade(i,tile),tile*i,0);
 const map=texture(sheet.canvas);
 for(let k=0;k<4;k++){
   const mat=new T.MeshStandardMaterial({map,metalness:k?.12:.49,roughness:k?.61:.24});
   mat.customProgramCacheKey=()=>'port20:'+k;
   mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     vec2 facade=vec2((${k}.+clamp(fract(vMapUv.x),.001,.999))*.25,vMapUv.y);
     diffuseColor*=texture2D(map,facade);`);
     s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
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
 const forest=instances(pines,tg,treeMat,false);
 const signalSets=[];
 for(const axis of [0,1])for(let j=0;j<3;j++){
   const ar=data.signals.filter(a=>a.axis===axis).map(a=>({x:a.x-(axis?.21*a.sign:0),y:5.22-j*.58,z:a.z+(axis?0:.21*a.sign),w:.233,h:.233,d:.233}));
   const b=instances(ar,new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial());
   signalSets.push({axis,j,b})
 }
 const uprights=[],poleColors=[0x495767,0x536078,0xffebb5];
 const sleeves=[[0,4.7,.18,9.4,.18],[-1.6,9.3,3.4,.16,.17],[-3,9.26,1.35,.2,.39]];
 for(const [i,[offset,y,w,h,d]] of sleeves.entries()){
   uprights.push(instances(data.lamps.map(a=>({x:a.x+offset*Math.cos(a.yaw),y,z:a.z+offset*Math.sin(a.yaw),w,h,d,rot:-a.yaw})),cube,new T.MeshLambertMaterial({color:poleColors[i]}),true))
 }
 const fall=new T.Object3D(),base=new T.Object3D();
 const animateFalls=(r)=>{
   for(const [uid,event] of r.fallen){
     if(event.settled)continue;

     const tree=uid<pines.length,index=tree?uid:uid-pines.length;
     const a=tree?pines[index]:data.lamps[index];
     const pose=fallPose(a,event,r.time);
     base.position.set(pose.x,pose.y,pose.z);
     base.quaternion.setFromAxisAngle(new T.Vector3(-Math.cos(event.dir),0,-Math.sin(event.dir)),pose.angle);
     base.updateMatrix();
     const apply=(m,x,y,rot,w,h,d)=>{
       fall.position.set(x*Math.cos(rot),y,-x*Math.sin(rot));fall.rotation.set(0,rot,0);fall.scale.set(w,h,d);fall.updateMatrix();
       fall.matrix.premultiply(base.matrix);m.setMatrixAt(index,fall.matrix);m.instanceMatrix.needsUpdate=true
     };
     if(tree)apply(forest,0,0,a.rot,a.h,a.h,a.h);
     else sleeves.forEach(([x,y,w,h,d],j)=>apply(uprights[j],x,y,-a.yaw,w,h,d));
     if(pose.settled)event.settled=true
   }
 };
 const showStrip=spikeTrap(root),showTraffic=cityFleet(root),showPeople=buildWalkers(root),wind=fine?grassWind(root,data,waves,ultra):null;
 const {positions,colours}=treeShape(circuits[0],fine?1:0,1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(positions,3));
 g.setAttribute('color',new T.BufferAttribute(Float32Array.from(colours,x=>(x/255)**2.2),3));
 const local=instances(pines.slice(0,ultra?115:56),g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),true);
 local.frustumCulled=false;local.count=0;
 let nearPine=null;
 if(ultra){
   const full=treeShape(circuits[0],2,1),geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(full.positions,3));
   geo.setAttribute('color',new T.BufferAttribute(Float32Array.from(full.colours,x=>(x/255)**2.2),3));
   nearPine=instances(pines.slice(0,9),geo,local.material,true);nearPine.count=0;nearPine.frustumCulled=false
 }
 const spot=new T.SpotLight(0xfff4dd,0,80,.48,.66,1.4);root.add(spot,spot.target);
 const tracks=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0x1e2025,transparent:true,opacity:.76,depthWrite:false}),360);
 tracks.frustumCulled=false;tracks.count=0;root.add(tracks);
 const smoke=canvas(128,128);glow(smoke,64,64,63,'#e1e6e9cf');
 const steam=Array.from({length:26},()=>{
   const p=new T.Sprite(new T.SpriteMaterial({map:texture(smoke.canvas),transparent:true,depthWrite:false}));
   root.add(p);p.visible=false;return p
 });
 let broken=0,tx=-5e4,tz=0,wheel=0,last=0;
 root.userData.update=(r,cam)=>{
   sky.position.copy(cam.position);sky.position.y+=914;waves.value=r.time;
   showStrip(r.strip);showTraffic(r,view);showPeople(r);animateFalls(r);wind?.(r);
   for(const {axis,j,b} of signalSets)b.material.color.set(lightPhase(r.clock20,axis)===j?[0xff163c,0xffbd18,0x19ff8a][j]:0x242b2f);
   if((r.px-tx)**2+(r.pz-tz)**2>64||broken!==r.fallen.size){
     tx=r.px;tz=r.pz;broken=r.fallen.size;local.count=0;
     if(nearPine)nearPine.count=0;
     const nearby=[];
     for(let i=0;i<pines.length;i++){
       const a=pines[i],d=(a.x-tx)**2+(a.z-tz)**2;
       if(d<(ultra?131:75)**2&&!r.fallen.has(i))nearby.push({a,d})
     }
     for(const {a,d} of nearby.sort((a,b)=>a.d-b.d)){
       const target=nearPine&&nearPine.count<9&&d<42**2?nearPine:local;
       if(target.count===target.instanceMatrix.count)break;
       ob.position.set(a.x,a.y,a.z);ob.rotation.set(0,a.rot,0);ob.scale.setScalar(a.h);ob.updateMatrix();target.setMatrixAt(target.count++,ob.matrix)
     }
     local.instanceMatrix.needsUpdate=true;if(nearPine)nearPine.instanceMatrix.needsUpdate=true
   }
   for(const g of turbines)g.rotation.z=r.time*.66;
   const sn=Math.sin(r.head),cs=Math.cos(r.head);
   spot.intensity=r.lights||r.fogs?360:0;spot.angle=r.fogs?.69:.408;spot.color.set(r.fogs?0xffdc7c:0xedf6ff);
   spot.position.set(r.px+sn*2.45,r.y+.69,r.pz-cs*2.45);
   const sx=r.px+sn*16,sz=r.pz-cs*16;
   spot.target.position.set(sx,altitude(sx,sz)-.48,sz);
   if((r.sliding||r.surface&&r.v>5)&&r.time-last>.031){
     last=r.time;
     for(const d of [-1,1]){
       const x=r.px-sn*1.52+d*.81*cs,z=r.pz+cs*1.52+d*.81*sn;
       ob.position.set(x,altitude(x,z)+.049,z);ob.rotation.set(0,-r.head-r.slip,0);ob.scale.set(.26,.008,Math.max(1.38,r.v*.058));ob.updateMatrix();
       tracks.setMatrixAt(wheel++%360,ob.matrix);tracks.count=Math.min(wheel,360);tracks.instanceMatrix.needsUpdate=true;
       const s=steam[wheel%steam.length];s.material.color.set(r.surface==='mud'?0xa26333:r.surface?0xd4b795:0xffffff);s.position.copy(ob.position);s.userData.born=r.time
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
 if(!v.renderer){if(typeof prepareLiteTown==='function')prepareLiteTown(v,r);return}
 const root=v.root;
 v.world.visible=false;
 v.land=buildCoast(v,r);root.add(v.land);v.lastPortShadow=null;
 if(v.renderer.initTexture){
   const textures=new Set();
   for(const group of [v.land,v.hero,...v.rivals])group.traverse(o=>{
     const image=o.material?.map;if(image)textures.add(image)
   });
   for(const t of textures)v.renderer.initTexture(t)
 }
 root.fog=new T.FogExp2('#bfd5df',v.detail===2?.00043:.00068);root.background.set('#bad7e5');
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
 dentMesh(v.hero,r);
 if(r.sunk)v.hero.position.y-=Math.min(2.44,(3-r.sunk+r.time)*1.91);
 r.bots.forEach((o,i)=>{
   const car=v.rivals[i];
   car.visible=!o.dnf&&Math.hypot(o.px-r.px,o.pz-r.pz)<950;
   if(car.visible){portPose(car,o,o.brake,r.time);dentMesh(car,o);if(o.sunk)car.visible=false}
 });
 const dist=(far?10.3:r.id===24?8.1:r.id>=20?7.14:6.42)+r.v*.006,yaw=r.head+(inside?0:r.slip*.68+(v.orbit||0));
 const sn=Math.sin(yaw),cs=Math.cos(yaw);
 c.clearViewOffset();c.fov=(inside?71:far?56:53)+r.v*.066+(r.boosting?5:0);
 c.near=inside?r.id===17?1.19:r.id===8?.54:.65:.09;
 const x=r.px-dist*sn,z=r.pz+dist*cs;
 if(inside)c.position.set(r.px,r.y+cockpits[r.id][0],r.pz);
 else c.position.set(x,Math.max(altitude(x,z)+1.2,r.y+(far?3.7:r.id>=20?2.74:2.33)-Math.sin(pitch)*dist),z);
 c.rotation.set(pitch-(inside?.112:far?.211:.163),-yaw,-r.steer*r.v*.00034,'YXZ');
 if(v.orbit&&!inside)c.lookAt(r.px,r.y+(r.id>=20?.84:.56),r.pz);
 c.updateProjectionMatrix();
 v.sun.target.position.copy(v.hero.position);
 v.sun.position.set(r.px+68,r.y+87,r.pz+49);
 v.land.userData.update(r,c);
 v.cameraMode=high;
 studioReflections(v,r.time);
 if(inside&&r.id>=20)v.hero.visible=false;
 const shadow=v.renderer.shadowMap,prior=shadow.autoUpdate,prev=v.lastPortShadow;
 // Keep the sun and its depth buffer in sync and refresh on teleports.
 const refresh=!prev||r.time-prev.time>=(v.quality<.8?.040:.016)||r.time<prev.time||
   Math.hypot(prev.x-r.px,prev.z-r.pz)>1.3||prev.inside!==inside;
 if(refresh)v.lastPortShadow={x:r.px,z:r.pz,time:r.time,inside};
 shadow.autoUpdate=refresh;
 try{v.renderer.render(v.root,c)}finally{v.hero.visible=true;shadow.autoUpdate=prior}
 if(inside)rearCameras(v,r,v.hero.position)
}

// Work on the local mesh only. Race damage is transient. Wheel hubs, the camera,
// spray particles, ground lighting and shadows keep their original transforms.
const panelBase=new WeakMap();
function dentMesh(car,o){
 const D=o.dents,hash=D?.join('/');
 if(!D||hash===car.userData.damageKey)return;
 car.userData.damageKey=hash;
 for(const mesh of car.children){
   if(!mesh.isMesh||mesh.layers.mask!==1||mesh.material.isShaderMaterial)continue;
   const g=mesh.geometry,p=g.attributes.position;
   if(!panelBase.has(g)){if(!D.some(Boolean))continue;panelBase.set(g,p.array.slice())}
   const src=panelBase.get(g),city=streetSpecs[o.id-20],L=city?.[8]||(o.id===8?2.08:2.44),W=city?.[9]||.87;
   if(!D.some(Boolean)){p.array.set(src);p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();continue}
   // Rebuild from the pristine panel on every change. Compress metal
   // along the contact normal and raise two creases around the impact.
   for(let j=g.userData.bodyStart||0;j<p.count;j++){
     const x=src[j*3],y=src[j*3+1],z=src[j*3+2],u=Math.abs(x)/W,v=Math.abs(z)/L;
     const flank=D[x>0?1:3]*easeHill((u-.24)*1.55)*Math.exp(-z*z*1.04);
     const end=D[z<0?0:2]*easeHill((v-.43)*1.81);
     const door=.84+.16*Math.cos(z*10+8*y),fold=Math.sin(v*27+u*2.7+.3);
     const cap=easeHill((y-.18)*2.5),bend=end*cap*(.092+.098*fold+.045*Math.cos(8*x));
     const side=flank*(.65+.35*Math.sin(5.2*y-1.42));
     if(!side&&!end){p.setXYZ(j,x,y,z);continue}
     p.setXYZ(j,x-Math.sign(x)*side*.39*door,
       Math.max(.02,y+bend+side*.109*Math.sin(9*z+4*y)),z-Math.sign(z)*end*L*(.207+.032*fold+.023*Math.cos(x*7)))
   }
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 }
}
// One reusable batch for all nearby moving limbs, one for contact shadows.
function buildWalkers(root){
 const capacity=96,ob=new T.Object3D(),dir=new T.Vector3(),up=new T.Vector3(0,1,0),tint=new T.Color();
 const profile=(list,n=10)=>new T.LatheGeometry(list.map(([y,w])=>new T.Vector2(w,y)),n);
 const limbShape=profile([[-1,0],[-.93,.62],[-.62,.76],[.26,.94],[.76,1],[.95,.75],[1,0]],8);
 const torso=profile([[-1,0],[-.92,.88],[-.58,.85],[-.07,.83],[.48,1.05],[.79,1.02],[.95,.74],[1,.28],[1,0]],14);
 const skull=profile([[-1,0],[-.86,.52],[-.36,.93],[.16,1],[.63,.88],[.94,.52],[1,0]],12);
 const batch=(g,n,name)=>{
   const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.82}),capacity*n);
   m.name=name;m.frustumCulled=false;m.receiveShadow=m.castShadow=true;m.setColorAt(0,tint);
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);root.add(m);return m
 };
 const parts=batch(limbShape,28,'Pedestrians'),shirts=batch(torso,1,'Jackets'),heads=batch(skull,6,'Faces');
 const shade=new T.InstancedMesh(new T.CircleGeometry(1,15).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x101626,opacity:.32,transparent:true,depthWrite:false}),capacity);
 shade.frustumCulled=false;root.add(shade);
 let facing=0;
 const limb=(a,b,r,col,d,shape)=>{
   const m=shape==='shirt'?shirts:shape==='head'?heads:parts;
   dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const length=dir.length();
   ob.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
   ob.scale.set(r,length*.5+r*.95,r*d);ob.quaternion.setFromUnitVectors(up,dir.normalize());
   if(d!==1)ob.rotateY(-facing);ob.updateMatrix();
   m.setColorAt(m.count,tint.set(col));m.setMatrixAt(m.count++,ob.matrix)
 };
 return r=>{
   for(const m of [parts,heads,shirts,shade])m.count=0;
   for(const p of r.walkers){
     if(shade.count>=capacity)break;
     facing=p.head;walkerPose(p,limb);
     ob.position.set(p.x,p.base+.01,p.z);ob.scale.set(.32,1,.28+.56*p.fall);ob.rotation.set(0,-p.head,0);ob.updateMatrix();
     shade.setMatrixAt(shade.count++,ob.matrix)
   }
   for(const m of [parts,heads,shirts,shade])if(m.count){
     m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
}
function spikeTrap(root){
 const unit=new T.Group();root.add(unit);unit.name='Road spikes';
 const band=new T.Mesh(new T.BoxGeometry(2,.065,.51),new T.MeshStandardMaterial({color:0x1d232d}));
 const spikes=new T.InstancedMesh(new T.ConeGeometry(.047,.23,7),new T.MeshStandardMaterial({color:0xe9eff5,metalness:.71,roughness:.26}),110);
 const marks=new T.InstancedMesh(new T.BoxGeometry(.36,.075,.53),new T.MeshBasicMaterial({color:0xffae19}),38);
 const ob=new T.Object3D();unit.add(band,spikes,marks);spikes.frustumCulled=marks.frustumCulled=false;
 let last;
 return a=>{
   unit.visible=!!a;if(!a||last===a)return;last=a;
   unit.position.set(a.x,altitude(a.x,a.z)+.066,a.z);unit.rotation.y=-Math.atan2(a.rz,a.rx);
   band.scale.x=a.width;spikes.count=marks.count=0;
   for(let x=-a.width+.12;x<a.width;x+=.2){
     ob.position.set(x,.137,0);ob.rotation.z=.23;ob.updateMatrix();spikes.setMatrixAt(spikes.count++,ob.matrix);
     if(spikes.count%4===0){
       ob.position.y=.008;ob.rotation.z=0;ob.updateMatrix();marks.setMatrixAt(marks.count++,ob.matrix)
     }
   }
   marks.instanceMatrix.needsUpdate=spikes.instanceMatrix.needsUpdate=true
 }
}
function buildTraps(root,data,box){
 const geo=new T.PlaneGeometry(1.16,1.45),mat=new T.MeshBasicMaterial({map:texture(radarSign())});
 const signs=new T.InstancedMesh(geo,mat,data.cameras.length*2),ob=new T.Object3D();
 signs.count=0;root.add(signs);
 for(const a of data.cameras){
   const {x,z,base,rx,rz,yaw}=a;
   box(x,base+2.38,z,.122,4.76,.122,0x596573);
   box(x,base+.34,z,.33,.68,.33,0x343e4c,yaw);
   box(x,base+4.77,z,.76,.64,.66,0xe5ae2e,yaw);
   box(x,base+4.48,z,.81,.083,.706,0x212b38,yaw);
   box(x,base+3.03,z,1.16,1.45,.162,0x1d2534,yaw);
   for(const d of [-1,1]){
     box(x-rz*.347*d,base+4.79,z+rx*.347*d,.48,.325,.058,0x141d2a,yaw);
     box(x-rz*.38*d,base+4.79,z+rx*.38*d,.142,.135,.071,0x5084a9,yaw);
     ob.position.set(x-rz*.09*d,base+3.03,z+rx*.09*d);
     ob.rotation.y=-yaw+(d<0?Math.PI:0);ob.updateMatrix();signs.setMatrixAt(signs.count++,ob.matrix)
   }
 }
}

function cityFleet(root){
 const tmp=new T.Object3D(),batches=new Map(),pal=new T.Color(),local=new T.Vector3();
 // Bake each low-detail silhouette once. The entire moving fleet uses a
 // single instanced draw per chassis, with an additional pair for the strobes.
 const officers=[],patrolMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.25});
 let patrolBody;
 for(const key of [...streetIds,'police']){
   const cop=key==='police',id=cop?26:key;
   const car=makeCar(...(cop?['#172743','#e5efff',26]:cars[id].slice(1,4)),id%3,true,id,1,{}),pos=[],norm=[],rgb=[],idx=[];
   let bodyStart=-1;
   car.updateMatrixWorld(true);
   car.traverse(o=>{
     if(!o.isMesh||o.material.map)return;
     const g=o.geometry,ps=g.attributes.position,ns=g.attributes.normal,offset=pos.length/3,m=o.material;
     if(o.parent===car&&bodyStart<0)bodyStart=offset;
     pal.copy(m.color);if(m===car.userData.lamp)pal.set(0xfbffe2);
     if(m===car.userData.brake)pal.set(0xec1c19);
     for(let j=0;j<ps.count;j++){
       local.fromBufferAttribute(ps,j).applyMatrix4(o.matrixWorld);pos.push(local.x,local.y,local.z);
       norm.push(ns.getX(j),ns.getY(j),ns.getZ(j));
       if(cop&&m.color.getHex()===0x172743&&Math.abs(local.z)<1.02&&local.y<.98)rgb.push(.86,.91,1);
       else rgb.push(pal.r,pal.g,pal.b)
     }
     for(const i of g.index.array)idx.push(i+offset)
   });free(car);
   const g=new T.BufferGeometry();g.setIndex(idx);
   for(const [name,arr] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
   if(cop){g.userData.bodyStart=Math.max(0,bodyStart);patrolBody=g;continue}
   const b=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.36}),16);
   b.count=0;b.frustumCulled=false;b.castShadow=b.receiveShadow=true;root.add(b);batches.set(id,b)
 }
 const blocks=(mat,size)=>{
   const b=new T.InstancedMesh(new T.BoxGeometry(),mat,size);b.count=0;b.frustumCulled=false;root.add(b);return b
 };
 const red=blocks(new T.MeshBasicMaterial({color:0xff1529}),8),blue=blocks(new T.MeshBasicMaterial({color:0x156fff}),8);
 const coldRed=blocks(new T.MeshStandardMaterial({color:0x972035}),10),coldBlue=blocks(new T.MeshStandardMaterial({color:0x1350ab}),10);
 function cruiser(index,a){
   let car=officers[index];
   if(!car){
     car=new T.Group();car.name='Patrol';
     const body=new T.Mesh(index===0?patrolBody:patrolBody.clone(),patrolMat);
     // A new vehicle must never inherit the first car's previous dent.
     body.geometry.userData.bodyStart=patrolBody.userData.bodyStart;
     if(index&&panelBase.has(patrolBody)){
       body.geometry.attributes.position.array.set(panelBase.get(patrolBody));body.geometry.computeVertexNormals()
     }
     body.castShadow=body.receiveShadow=true;car.add(body);root.add(car);officers[index]=car
   }
   car.visible=true;car.position.copy(tmp.position);car.rotation.copy(tmp.rotation);
   dentMesh(car,{id:26,dents:a.dents||[0,0,0,0]})
 }
 const shade=blocks(new T.MeshBasicMaterial({color:0x101626,transparent:true,opacity:.59,depthWrite:false}),68);
 const stop=blocks(new T.MeshBasicMaterial({color:0xff1616}),136);
 const armor=blocks(new T.MeshStandardMaterial({color:0x27323c,metalness:.68,roughness:.37}),64);
 const lightMeshes=[red,blue,coldRed,coldBlue,shade,stop,armor];
 const block=(b,o,x,y,z,w,h,d)=>{
   const sn=Math.sin(o.head),cs=Math.cos(o.head),X=o.px+x*cs-z*sn,Z=o.pz+x*sn+z*cs;
   tmp.position.set(X,altitude(X,Z)+y,Z);tmp.scale.set(w,h,d);
   tmp.rotation.set(0,-o.head,0,'YXZ');tmp.updateMatrix();b.setMatrixAt(b.count++,tmp.matrix)
 };
 return (r,v)=>{
   for(const b of batches.values())b.count=0;
   let n=0;for(const car of officers)car.visible=false;
   for(const b of lightMeshes)b.count=0;
   const dist=v.detail===2?1080:v.detail?745:474;
   for(const list of [r.traffic,r.cops,r.foreign])for(const a of list){
     if((a.px-r.px)**2+(a.pz-r.pz)**2>dist*dist)continue;
     const b=batches.get(a.id),x=a.px,z=a.pz,s=streetSpecs[a.id-20],sn=Math.sin(a.head),cs=Math.cos(a.head);
     if(!b||b.count>=b.instanceMatrix.count)continue;
     tmp.position.set(x,altitude(x,z)+.012,z);tmp.scale.setScalar(1);
     tmp.rotation.set(Math.atan((altitude(x+sn,z-cs)-altitude(x-sn,z+cs))*.5),-a.head,Math.atan((altitude(x+cs,z+sn)-altitude(x-cs,z-sn))*.5),'YXZ');
     tmp.updateMatrix();
     if(a.law||a.watch)cruiser(n++,a);else b.setMatrixAt(b.count++,tmp.matrix);
     block(shade,a,0,.042,0,1.87,.012,s[8]*1.76);
     if(a.brake&&!a.dents?.[2])for(const d of [-1,1])block(stop,a,d*.57,s[10]*.78,s[8]+.06,.39,.066,.044);
     if(a.law||a.watch){
       if(a.armored){
         const front=-s[8]-.11+.41*(a.dents?.[0]||0);
         for(const d of [-1,1]){
           block(armor,a,.997*d,.53,0,.112,.53,1.98);
           block(armor,a,.51*d,.51,front,.125,.712,.136)
         }
         for(const y of [.29,.64])block(armor,a,0,y,front,1.86,.105,.15)
       }
       block(a.law?red:coldRed,a,-.24,s[11]+.066,0,.48,.116,.22);block(a.law?blue:coldBlue,a,.24,s[11]+.066,0,.48,.116,.22)
     }
   }
   const blink=Math.floor(r.time*7)%2;
   red.material.color.set(blink?0xff1839:0x541e30);blue.material.color.set(blink?0x183258:0x28caff);
   for(const b of batches.values())if(b.count)b.instanceMatrix.needsUpdate=true;
   for(const b of lightMeshes)if(b.count)b.instanceMatrix.needsUpdate=true
 }
}
// Eight-bit scalar aggregate gives a true 8192² surface without retaining
// a 256 MB RGBA backing canvas. The same field drives the road normals.
function stoneMap(){
 const n=8192,buf=new Uint8Array(n*n),rand=randomSource(359);
 const tile=asphalt().getContext('2d',{willReadFrequently:true});
 for(let j=0;j<n/2;j+=128){
   const d=tile.getImageData(0,j,4096,128).data;
   for(let y=0;y<128;y++)for(let x=0;x<4096;x++){
     const k=(j+y)*n*2+x*2,t=d[(y*4096+x)*4],chip=rand();
     const val=clamp(t+(chip<.068?34:chip>.96?-18:0),22,225);
     buf[k]=val+rand()*11;buf[k+1]=val-rand()*10;
     buf[k+n]=val-rand()*9;buf[k+n+1]=val+(chip<.068?-21:rand()*8)
   }
 }
 const tex=new T.DataTexture(buf,n,n,T.RedFormat,T.UnsignedByteType);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=12;tex.needsUpdate=true;return tex
}
function grassWind(root,data,t,ultra){
 const q=new T.BufferGeometry();
 q.setAttribute('position',new T.Float32BufferAttribute([-.045,0,0,.045,0,0,.017,.24,.028],3));
 q.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   s.uniforms.grassTime=t;
   s.vertexShader='uniform float grassTime;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.x+=position.y*.39*sin(2.4*grassTime+instanceMatrix[3].x*.58+instanceMatrix[3].z*.34);')
 };
 const blades=new T.InstancedMesh(q,mat,ultra?19440:4800);
 blades.frustumCulled=false;blades.receiveShadow=true;blades.count=0;root.add(blades);
 const ob=new T.Object3D(),tint=new T.Color();
 // Each patch keeps the same seed. Reuse overlapping tiles instead of
 // recalculating the height and road clearance for every blade every 8 m.
 blades.setColorAt(0,tint);
 const patches=new Map(),matrices=blades.instanceMatrix.array,colors=blades.instanceColor.array;
 let previous='';
 return r=>{
   const cx=Math.round(r.px/8),cz=Math.round(r.pz/8),key=cx+':'+cz;
   if(key===previous)return;
   previous=key;blades.count=0;
   const range=ultra?4:3;
   for(let i=cx-range;i<=cx+range;i++)for(let j=cz-range;j<=cz+range;j++){
     const tile=i*2048+j,old=patches.get(tile),start=blades.count;
     if(old){
       matrices.set(old.m,start*16);colors.set(old.c,start*3);blades.count+=old.count;
       continue
     }
     const rand=randomSource(233+i*8917+j*39343);
     for(let k=0;k<(ultra?48:19);k++){
       const x=8*i+rand()*8,z=8*j+rand()*8;
       if(x>-1820&&x< -340&&Math.abs(z)<740||data.plaza(x,z)||z>2200)continue;
       const path=data.near(x,z);
       if(path&&path.dist<path.width+.5)continue;
       const h=altitude(x,z)-.148;
       for(let m=0;m<5;m++){
         ob.position.set(x+rand()*.41,h,z+rand()*.41);
         ob.rotation.set(0,rand()*tau,rand()*.9-.45);ob.scale.set(1,.54+rand()*.87,1);ob.updateMatrix();
         blades.setColorAt(blades.count,tint.setHSL(.185+rand()*.079,.427,.21+rand()*.19));
         blades.setMatrixAt(blades.count++,ob.matrix)
       }
     }
     patches.set(tile,{m:matrices.slice(start*16,blades.count*16),c:colors.slice(start*3,blades.count*3),count:blades.count-start});
     if(patches.size>215)patches.delete(patches.keys().next().value)
   }
   blades.instanceMatrix.needsUpdate=true;blades.instanceColor.needsUpdate=true
 }
}
