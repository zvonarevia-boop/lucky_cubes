'use strict';
const T=THREE;
function texture(image,repeat=1){
 const t=new T.CanvasTexture(image);
 t.colorSpace=T.SRGBColorSpace;t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.y=repeat;t.anisotropy=12;return t
}
function free(root){
 const materials=new Set(),geometries=new Set();
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material)});
 for(const m of materials){if(m.map)m.map.dispose();m.dispose()}
 for(const g of geometries)g.dispose();
 root.removeFromParent()
}
function branding(alt=false){
 const c=canvas(1024,128);
 c.fillStyle=alt?'#ed1928':'#121721';c.fillRect(0,0,1024,128);
 c.transform(1,0,-.21,1,16,0);
 for(let x of [70,570]){
   for(let j=0;j<3;j++){c.fillStyle=alt?'#fff':'#ff2033';c.fillRect(x+24*j,24,16,80)}
   c.fillStyle='#fff';c.font='900 96px Arial,sans-serif';c.fillText('VOLT',x+87,98,253);
   c.font='900 42px Arial,sans-serif';c.fillText('GP',x+357,61,72)
 }
 return c.canvas
}
// A continuous road surface, segmented by arc length. Side walls, paint and
// kerbs share vertex buffers, including the staggered grid and finish line.
function buildWorld(root,tr,index){
 const L=tr.L,r=randomSource(440+index),dusk=tr.biome===1;
 const solid=(color,opt)=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opt});
 const add=(g,m)=>{let mesh=new T.Mesh(g,m);root.add(mesh);return mesh};
 const railBatches=[];
 const quadBatch=()=>{
   let pos=[],uv=[],cols=[],idx=[],rails=[];
   return {quad(a,b,c,d,col,low=0,high=1,left=0,right=1){
    const l=pos.length/3,co=new T.Color(col);
    if(a.rail)for(const point of [a,b,c,d])if(point.rail)rails.push([l+[a,b,c,d].indexOf(point),...point.rail]);
    pos.push(...a,...b,...c,...d);uv.push(left,low,right,low,right,high,left,high);
    for(let i=0;i<4;i++)cols.push(co.r,co.g,co.b);
    idx.push(l,l+1,l+2,l,l+2,l+3);
   },finish(m){
     const g=new T.BufferGeometry();
     for(const [name,arr,k] of [['position',pos,3],['uv',uv,2],['color',cols,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,k));
     if(rails.length)railBatches.push({rails,attr:g.attributes.position});
     g.setIndex(idx);m.vertexColors=true;return add(g,m)
   }}
 }
 let guard=false;
 const p=(s,x,y)=>{
   const a=tr.at(s,x),out=[a.x,y,a.z];
   if(guard&&Math.abs(x)>11.25)out.rail=[s,Math.sign(x),a.x,y,a.z,a.rx,a.rz];
   return out
 };
 let railStamp='';
 root.userData.bendRails=(r,yaw,inside)=>{
   const wear=r&&updateGuards(r,yaw,inside);
   const stamp=wear?.marks.map(m=>[m.side,m.s,m.depth,Math.min(.12,r.time-m.time)].join('/')).join('|')||'';
   if(stamp===railStamp)return;
   railStamp=stamp;
   for(const {rails,attr} of railBatches){
     for(const [i,s,side,x,y,z,rx,rz] of rails){
       const depth=stamp?railDepth(r,side,s):0;
       const bend=depth*(1-.79*clamp((y-.85)/3.2,0,1));
       attr.setXYZ(i,x+rx*side*bend,y-Math.min(.22,y*.21)*depth,z+rz*side*bend)
     }
     attr.needsUpdate=true
   }
 };
 buildWeather(root,tr);
 const coat=roadLight(root,tr);
 const surface=quadBatch(),paint=quadBatch(),signs=quadBatch(),red=quadBatch(),green=quadBatch(),fence=quadBatch();
 function strip(batch,a,b,u,v,h1,h2,col,t0=0,t1=1){
   batch.quad(p(a,u,h1),p(a,v,h2),p(b,v,h2),p(b,u,h1),col,t0,t1)
 }
 function wall(batch,a,b,x,low,high,col,repeat=1){
   batch.quad(p(a,x,low),p(b,x,low),p(b,x,high),p(a,x,high),col,0,1,0,repeat)
 }
 const n=Math.round(L/3),m=Math.round(L/18);
 for(let i=0;i<n;i++){
   const a=i*L/n,b=(i+1)*L/n;
   strip(surface,a,b,-7.7,7.7,0,0,0xffffff,i/n*m,(i+1)/n*m);
   for(let d of [-1,1]){
     strip(green,a,b,d*7.68,d*12,-.008,-.008,i%4<2?tr.green:new T.Color(tr.green).multiplyScalar(.88),a/4,b/4);
     strip(paint,a,b,d*7.48,d*7.68,.017,.017,0xffffff);
     strip(paint,a,b,d*7.68,d*8.62,.038,.007,i%2?0xfcf7e9:0xe5242e);
     strip(paint,a,b,d*8.62,d*8.77,.01,.004,0xf3eeed);
     strip(paint,a,b,d*11.2,d*11.86,.003,.003,0x35402c);
     guard=true;
     for(const [y1,y2,col] of [[0,.22,0x3c4652],[.22,.37,0x7d8690],[.37,.48,0xb6c1c4],[.48,.61,0x414951],[.61,.76,0x919ba6],[.76,.88,0xe0e4ea]])wall(paint,a,b,d*11.83,y1,y2,col);
     wall(fence,a,b,d*11.95,.89,3.98,0xffffff,1);
     if(i%2===0){
       wall(paint,a,a+.12,d*11.83,0,4.08,0x394252);
       strip(paint,a,a+.12,d*11.83,d*11.26,4.08,4.77,0x343b3c);
     }
     for(const y of [2.4,3.95])wall(paint,a,b,d*11.9,y,y+.056,0x464e56);
     if(i%6<4){
       let batch=i%24<11?red:signs;
       batch.quad(p(a,d*11.76,.05),p(b,d*11.76,.05),p(b,d*11.76,1.05),p(a,d*11.76,1.05),0xffffff,0,1,d<0?i%4/4:1-i%4/4,d<0?(i%4+1)/4:1-(i%4+1)/4)
     }
     guard=false;
   }
 }
 for(let i=0;i<8;i++){
   const x=i%2?-2.5:2.5,s=i*7+2.9;
   strip(paint,s,s+.12,x-1.6,x+1.6,.022,.022,0xfdfdfc);
   for(let d of [-1,1])strip(paint,s-1.8,s,x+1.6*d,x+1.6*d-d*.12,.02,.02,0xfffcfa);
   strip(paint,s-2,s-1.91,x-.28,x+.28,.02,.02,0xffba24)
 }
 for(let i=0;i<32;i++)for(let j=0;j<3;j++)strip(paint,-5+j*.47,-4.53+j*.47,i*.47-7.52,(i+1)*.47-7.52,.022,.022,(i+j)%2?0x171725:0xffffff);
 const c=canvas(128,128);c.lineWidth=1.5;c.strokeStyle='#282f3780';c.beginPath();
 for(let i=-128;i<=256;i+=16){c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i,0);c.lineTo(i-128,128)}c.stroke();
 fence.finish(solid(0xffffff,{map:texture(c.canvas),transparent:true,depthWrite:false}));
 const road=texture(asphalt());
 const asphaltMesh=surface.finish(coat(new T.MeshStandardMaterial({map:road,bumpMap:road,bumpScale:.009,roughness:tr.precip>0?.37:.79,metalness:tr.precip>0?.16:.04,side:T.DoubleSide}),true));
 asphaltMesh.receiveShadow=true;asphaltMesh.layers.set(1);
 const turf=canvas(256,256);turf.fillStyle='#e7e7e7';turf.fillRect(0,0,256,256);
 for(let j=0;j<15000;j++){turf.fillStyle=r()<.5?'#4c4c4c55':'#ffffff77';turf.fillRect(256*r(),256*r(),1,4)}
 green.finish(coat(solid(0xffffff,{map:texture(turf.canvas)}))).layers.set(1);
 const floor=add(new T.PlaneGeometry(1900,1900),solid(tr.green));floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.layers.set(1);
 // Pit buildings, grandstands, sponsor boards and gantries.
 const boxes=[];
 function box(s,x,y,w,h,d,color,rot=0){
   const b=tr.at(s,x);boxes.push([b.x,y,b.z,w,h,d,b.yaw+rot,color])
 }

 for(const s of standSites(tr)){
   const d=s<110?-1:1;
   box(s,d*22,1.14,12,2.4,36.8,0x868a96);
   for(let j=0;j<9;j++){
     const y=2.48+j*.747;
     box(s,d*(22+(j-4)*1.32),y-.391,1.33,.782,36.8,j%2?0x48576c:0x344259);
     box(s,d*(21.38+(j-4)*1.32),y-.054,.079,.095,36.8,0x8292ae)
   }
   buildStand(root,tr,s,root.userData.time);
   for(let i=-16;i<18;i+=8){
     box(s+i,26*d,7,.25,11,.36,0x45495a);
     box(s+i,d*21.2,12.3,14,.32,.26,0xbabcc2)
   }
   box(s,d*21,12.55,14.7,.32,37,0x303644);
   box(s,d*13.7,12.62,.21,.6,37,0xe5e4d7);
   wall(signs,s-18.4,s+18.4,d*15.8,1.05,2.45,0xffffff,3);
 }
 buildHazards(root,tr,coat);
 for(let s=-73;s<=64;s+=13){
   box(s,21,3.8,11,7.6,12.9,0xc0c7ca);
   for(let y of [2,5.7])box(s,15.43,y,.16,2.36,12,0x253246);
   for(let j=-5;j<6;j+=2.5)box(s+j,15.3,5.7,.12,2.4,.11,0x8396a0);
   box(s,15.2,7.75,2,.37,13,0x292d3a);
   box(s,15.2,3.61,2,.36,13,0xb12932);
   wall(red,s+6.46,s-6.46,14.81,7.9,9.5,0xffffff);
 }
 for(let s of [61,L*.38,L*.74]){
   for(let d of [-1,1])box(s,11.38*d,3.4,.42,6.8,.66,0x282e36);
   box(s,0,6.9,23.3,2.75,.65,0x171a20);
   for(let d of [-1,1])signs.quad(p(s+d*.35,11.6*d,5.61),p(s+d*.35,-11.6*d,5.61),p(s+d*.35,-11.6*d,8.2),p(s+d*.35,11.6*d,8.2),0xffffff);
   box(s,0,5.3,4,.65,.6,0x19191c);
   for(let j=-2;j<3;j++)box(s-.32,j*.78,5.3,.36,.33,.1,0xc42631)
 }
 plantForest(root,tr);
 for(let i=0;i<L;i+=48){
   const d=i%96?1:-1;
   box(i,d*12.7,5.2,.12,10.4,.12,0x4a5363);
   box(i,d*12.7,10.3,.28,.7,1.8,0xe8edfc);
   if(index===2&&i%144===0){
     for(let q of [-1,1])box(i+q*4,d*17,4,.7,8,.7,0xc72426);
     box(i,d*17,6.5,.7,.5,11,0xbf1b1b);box(i,d*17,8,1,.65,12,0x231e2a)
   }
 }
 for(let s=0;s<L;s+=8)if(Math.abs(tr.curve(s))>.014){
   const sign=Math.sign(tr.curve(s)),a=-sign*11.45;
   for(let j of [-1,1]){let y=2+j*.25;
     paint.quad(p(s-.6*sign,a,y+j*.27),p(s+.02*sign,a,y-j*.27),p(s+.43*sign,a,y-j*.27),p(s-.19*sign,a,y+j*.27),0xffcf21)}
   wall(paint,s-1,s+1,a-sign*.11,1.3,2.7,0x242530);
 }
 signs.finish(solid(0xffffff,{map:texture(branding())}));red.finish(solid(0xffffff,{map:texture(branding(true))}));
 paint.finish(coat(solid(0xffffff)));
 const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),boxes.length),o=new T.Object3D();
 boxes.forEach(([x,y,z,w,h,d,rot,col],i)=>{
    o.position.set(x,y,z);o.rotation.y=rot;o.scale.set(w,h,d);o.updateMatrix();inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,new T.Color(col))
 });
 root.add(inst)
}
// Three geometric levels of detail. Share one vertex buffer per species,
// variant and distance class. The forest is stationary in world space.
function forestMap(tr){
 const rng=randomSource(38091+tr.id*411),trees=[],L=tr.L;
 const palm=tr.biome===1;
 for(let d of [-1,1])for(let row=0;row<(palm?2:3);row++){
   const spacing=(palm?15:7.8)+row*1.14;
   for(let station=0;station<L;station+=spacing){
     const s=station+rng()*spacing*.8,dist=16.5+row*11+rng()*6.2;
     if(row<2&&(s<112||s>L-85||Math.abs(s-L*.52-18)<53))continue;
     const a=tr.at(s,dist*d);
     if(tr.ps.some((q,i)=>!(i%7)&&(q.x-a.x)**2+(q.z-a.z)**2<15.7**2))continue;
     const h=(palm?9:10)+rng()*(palm?5:9)+row*1.9;
     const rot=rng()*tau,w=h*(.84+.37*rng()),matrix=new T.Matrix4().makeRotationY(rot);
     matrix.scale(new T.Vector3(w,h,w));matrix.setPosition(a.x,-.14,a.z);
     trees.push({x:a.x,z:a.z,h,w,variant:rng()<.5?0:1,matrix,shade:new T.Color().setScalar(.74+.62*rng())})
   }
 }
 return trees
}
function plantForest(root,tr){
 const trees=forestMap(tr);
 // Upload the complete, permanent stand of trees when a track opens.
 // All three meshes for each species share the same positions and colours.
 // Overlap detail ranges, with complementary screen-door masks instead
 // of swapping entire tree silhouettes between two consecutive frames.
 const batches=Array.from({length:6},(_,n)=>{
   const lod=n>>1,{positions,colours}=treeShape(tr,lod,n%2);
   const geo=new T.BufferGeometry();
   const rgb=new Float32Array(colours.length),table=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r);
   for(let i=0;i<rgb.length;i++)rgb[i]=table[colours[i]];
   geo.setAttribute('position',new T.BufferAttribute(positions,3));
   geo.setAttribute('color',new T.BufferAttribute(rgb,3));
   const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
   material.customProgramCacheKey=()=>'trees-'+lod;
   material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec2 canopy;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       float treeDepth=length(instanceMatrix[3].xz-cameraPosition.xz);
       float nearMix=smoothstep(27.,43.,treeDepth);
       float farMix=smoothstep(70.,110.,treeDepth);
       canopy=${['vec2(0.,farMix)','vec2(farMix,nearMix)','vec2(nearMix,1.)'][lod]};
       if(canopy.y<=canopy.x)gl_Position=vec4(2.,2.,2.,1.);`);
     shader.fragmentShader='varying vec2 canopy;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
       #include <clipping_planes_fragment>
       float mask=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
       if(mask<canopy.x||mask>=canopy.y)discard;`)
   };
   const group=new T.InstancedMesh(geo,material,trees.length);
   group.count=0;group.frustumCulled=false;group.name='Forest '+n;
   if(lod)group.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(group);return group
 });
 function place(index,tree){
   const g=batches[index+tree.variant];
   g.setMatrixAt(g.count,tree.matrix);g.setColorAt(g.count++,tree.shade)
 }
 // The two base batches are immutable and have no distance cutoff.
 for(const tree of trees)place(0,tree);
 const forward=new T.Vector3();
 let px=Infinity,pz=Infinity,fx=0,fz=0,fov=0;
 root.userData.forest=(x,z,quality,camera,mirrors=false)=>{
   const cone=!camera||camera.view?.enabled||mirrors?Math.PI:
     Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.16;
   if(camera){
     camera.getWorldDirection(forward);forward.y=0;forward.normalize()
   }
   if((px-x)**2+(pz-z)**2<3.6&&Math.abs(fov-cone)<.03&&
      Math.abs(fx-forward.x)+Math.abs(fz-forward.z)<.06)return;
   fx=forward.x;fz=forward.z;fov=cone;
   const edge=Math.cos(cone);
   px=x;pz=z;
   for(let i=2;i<6;i++)batches[i].count=0;
   // Send only potentially visible extra branches to the GPU. The buffers,
   // models and locations have all been prepared before the countdown.
   for(const tree of trees){
     const dx=tree.x-x,dz=tree.z-z,distance=dx*dx+dz*dz;
     if(distance>113*113||fx*dx+fz*dz+15<edge*Math.sqrt(distance))continue;
     if(distance>24*24)place(2,tree);
     if(distance<46*46)place(4,tree)
   }
   for(let i=2;i<6;i++){
     const g=batches[i];
     g.visible=g.count>0;g.instanceMatrix.needsUpdate=true;
     if(g.instanceColor)g.instanceColor.needsUpdate=true
   }
 }
}

function environment(){
 const c=canvas(1024,512);
 c.fillStyle=grad(c,0,0,0,260,'#6797c9','#c9dded','#fff7ea');c.fillRect(0,0,1024,512);
 c.fillStyle=grad(c,0,240,0,512,'#222636','#8f949b','#41454b');c.fillRect(0,240,1024,272);
 for(let i=0;i<8;i++){
   c.fillStyle='#192334';c.fillRect(135*i,180+20*(i%3),85,68);
   c.fillStyle='#ffffff';c.fillRect(135*i,165+20*(i%3),85,11);
   c.fillStyle='#ffffff';c.fillRect(135*i+20,77,32,62)
 }
 c.fillStyle=grad(c,0,180,0,259,'#dae9fa00','#d9eeffa1','#fffdf1','#8c9ca400');c.fillRect(0,180,1024,79);
 for(const x of [16,285,538,836]){
   c.fillStyle='#f9ffff';c.fillRect(x,119,119,9);c.fillRect(x+14,134,85,3);
   c.fillStyle='#141924';c.fillRect(x+18,280,109,40);c.fillStyle='#dde5f1';c.fillRect(x+4,274,160,6)
 }
 const t=texture(c.canvas);t.mapping=T.EquirectangularReflectionMapping;return t
}
// An instanced translucent plume. Keep the first billboards at the actual
// tailpipe and widen the wake with speed. After release the last puffs drift out.
function exhaustTrail(car){
 const {outlets}=car.userData;
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 const n=48,ports=[],seeds=[],rnd=randomSource(416);
 for(let i=0;i<n;i++){
   ports.push(...outlets[i%outlets.length]);
   seeds.push((i+.35)/n,rnd(),rnd(),rnd())
 }
 g.instanceCount=n;
 g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(ports),3));
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
 const t={value:new T.Vector4()};
 const mat=new T.ShaderMaterial({uniforms:{flow:t},transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 origin;attribute vec4 seed;uniform vec4 flow;
    varying vec2 coord;varying float life,alpha;
    void main(){
      coord=uv*2.-1.;
      life=fract(seed.x+flow.x*2.08);
      alpha=step(flow.y,life)*step(life,flow.z);
      float drift=sign(origin.x);
      vec3 p=origin;
      p.x+=life*(drift*(.21+.53*seed.w)+.31*sin(seed.z*58.+life*5.));
      p.y+=life*(.26+seed.z*.47)+.071*life*sin(life*7.+seed.y*42.);
      p.z+=life*(1.9+flow.w*1.1+.44*seed.y);
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.xy+=coord*(.064+life*(.29+seed.y*.35));
      gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`varying vec2 coord;varying float life,alpha;
    void main(){
      float r=length(coord)+.091*sin(9.*coord.x+18.*life)*sin(7.*coord.y);
      float mask=(1.-smoothstep(.06,1.,r))*(1.-life)*(1.-life)*alpha;
      if(mask<.004)discard;
      vec3 dust=mix(vec3(.054,.115,.22),vec3(.75,.85,.98),smoothstep(.06,.68,life));
      vec3 hot=mix(vec3(.36,1.,1.),vec3(.03,.34,1.),smoothstep(0.,.11,life));
      gl_FragColor=vec4(mix(hot,dust,smoothstep(.03,.166,life)),mask*(.46+.47*step(life,.096)));
      #include <colorspace_fragment>
    }`
 });
 const trail=new T.Mesh(g,mat);trail.name='Nitro exhaust';trail.visible=false;trail.frustumCulled=false;trail.renderOrder=6;trail.layers.set(1);
 car.add(trail);
 let fired=false,begin=0,stop=-1;
 car.userData.puff=(time,driver)=>{
   if(!driver||!time){trail.visible=fired=false;stop=-1;return}
   if(driver.boosting){
     if(!fired)begin=time-.026;
     stop=time
   }
   fired=!!driver.boosting;
   trail.visible=time>=stop&&time-stop<.48;
   if(trail.visible)t.value.set(time,(time-stop)*2.08,(time-begin)*2.08,Math.min(1,driver.v*.012))
 }
}
function neonPool(car,parts){
 const c=canvas(256,416),color=trimLight(parts);
 c.save();c.translate(128,209);c.scale(1,1.66);
 for(const d of [-1,1]){
   glow(c,d*43,0,85,color+'b5');
   glow(c,d*35,72,48,color+'ba');
   for(let j=-2;j<=2;j++)glow(c,41*d,j*17,38,color+'75')
 }
 glow(c,0,86,42,color+'9c');c.restore();
 const mat=new T.MeshBasicMaterial({map:texture(c.canvas),transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
 const pool=new T.Mesh(new T.PlaneGeometry(4.52,6.42),mat);
 pool.position.y=.054;pool.rotation.x=-Math.PI*.5;pool.layers.set(1);pool.renderOrder=3;car.add(pool)
}
function model(id,lod,density=4,parts={},circuit=false){
 const cfg=tuned(id,parts),car=makeCar(...cfg.slice(1,4),id%3,lod,id,density,parts,circuit);
 car.traverse(o=>{if(o.isMesh){o.castShadow=!lod;o.receiveShadow=!lod}});
 const c=canvas(128,256);c.fillStyle='#000';c.shadowColor='#000';c.shadowBlur=14;
 for(let i=0;i<3;i++){c.fillRect(37,34,54,190);for(const y of [41,177])c.fillRect(20,y,88,31)}
 if(id===17){
   c.clearRect(0,0,128,256);c.shadowBlur=0;
   c.save();c.translate(64,128);c.scale(1,2.21);glow(c,0,0,60,'#000000ed');c.restore()
 }
 if(circuit){
   // Bake the contact patches at the actual axle spacing of this chassis.
   c.clearRect(0,0,128,256);c.shadowBlur=0;
   c.translate(64,128);c.scale(128/3.13,256/6.12);
   c.save();c.scale(id===8?.84:1.04,2.52);glow(c,0,0,1.12,'#000000ff');glow(c,0,0,.91,'#000000ff');c.restore();
   for(const {position:{x,z}} of car.userData.wheels){
     c.save();c.translate(x,z);c.scale(id===8?.32:.44,.56);
     glow(c,0,0,1.22,'#000000ff');glow(c,0,0,.72,'#000000ff');c.restore()
   }
 }
 const sh=new T.Mesh(new T.PlaneGeometry(3.13,6.12),new T.MeshBasicMaterial({map:texture(c.canvas),transparent:true,opacity:circuit?.93:.8,depthWrite:false}));
 sh.rotation.x=-Math.PI*.5;sh.position.y=.044;sh.layers.set(1);car.add(sh);
 if(circuit){sh.renderOrder=2;car.userData.contact=sh}
   if(parts.led)neonPool(car,parts);
   if(!lod)exhaustTrail(car);
 return car
}
class View {
 constructor(el){
   this.el=el;this.root=new T.Scene();this.cam=new T.PerspectiveCamera(54,1,.075,1500);
   this.detail=typeof profile==='undefined'?2:profile.detail??2;
   const renderer=this.renderer=new T.WebGLRenderer({canvas:el,antialias:this.detail===2,powerPreference:'high-performance'});
   // One dense 8K livery for the featured car. Avoid keeping a second
   // large atlas alive when the player previews another car.
   const maximum=renderer.capabilities?.maxTextureSize||4096;
   const gl=renderer.getContext?.();
   const dims=gl?.getParameter?.(gl.MAX_VIEWPORT_DIMS);
   globalThis.voltMaxSize=renderer.capabilities?.isWebGL2?Math.min(maximum,gl?.getParameter?.(gl.MAX_RENDERBUFFER_SIZE)||maximum,dims?.[0]||maximum,dims?.[1]||maximum):4096;
   this.maxTexture=maximum;
   const small=typeof navigator!=='undefined'&&navigator.deviceMemory<=4;
   this.skyWidth=small?Math.min(maximum,4096):maximum;
   this.paintScale=this.detail===0?Math.min(2,maximum/1024):this.detail===2&&!small&&maximum>=8192&&renderer.capabilities?.isWebGL2?8:Math.min(4,maximum/1024);
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   this.root.environment=environment();
   const sun=this.sun=new T.DirectionalLight('#fff0d6',2.45);
   this.probeSide=0;
   this.coastShadow=this.detail===2&&!small&&maximum>=4096?4096:this.detail?2048:1024;
   sun.castShadow=true;sun.shadow.mapSize.setScalar(Math.min(2048,this.coastShadow));
   Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:1,far:65});
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.00015;
   this.hemi=new T.HemisphereLight('#d9eeff','#c6b9b1',1.25);
   const key=this.key=new T.DirectionalLight('#f0f7ff',1.36);key.position.set(-4,6,-5);
   this.root.add(this.hemi,key,sun,sun.target);
   this.cam.layers.enable(1);
   this.reflectCam=new T.PerspectiveCamera();
   this.mirror=new T.WebGLRenderTarget(768,432);
   this.rivals=[];this.angle=0;this.quality=1;this.spare=null;
 }
 load(i,id,parts={},freeDrive=false){
   // The two scenes share a renderer, but not the car finish or shadow map.
   const dim=freeDrive?this.coastShadow:Math.min(2048,this.coastShadow);
   const shadow=this.sun.shadow;
   if(shadow.mapSize.x!==dim){
     shadow.map?.dispose();shadow.map=null;shadow.mapSize.setScalar(dim);
     this.sunTick=null;this.renderer.shadowMap.needsUpdate=true
   }
   this.hasFilm=finishes.indexOf(parts.finish)>0;
   if(this.index!==i){
     this.refreshed=-Infinity;this.probeAt=null;
     if(this.world)free(this.world);
     let tr=this.tr=circuits[i];this.index=i;
     const group=this.world=new T.Group();this.root.add(group);
     this.root.background=new T.Color(tr.haze);
     this.root.fog=new T.FogExp2(tr.haze,tr.fog);
     this.sun.color.set(tr.sun);this.sun.intensity=2.28*tr.light;
     this.hemi.intensity=1.28*tr.light;
     const sky=panorama(i,false,this.skyWidth);
     let g=new T.CylinderGeometry(976,976,1024,160,1,true),uv=g.attributes.uv;
     for(let j=0;j<uv.count;j++)uv.setX(j,.742-uv.getX(j));
     this.sky=new T.Mesh(g,new T.MeshBasicMaterial({map:texture(sky),fog:false,side:T.BackSide,depthWrite:false}));
     this.sky.renderOrder=-2;group.add(this.sky);
     buildWorld(group,tr,i)
   }
   const look=(freeDrive?'coast:':'circuit:')+visualKey(id,parts);
   if(look!==this.look){
     const reuse=this.spare?.look===look;
     if(this.spare&&!reuse)free(this.spare.car);
     if(this.paintScale===8&&this.hero){free(this.hero);this.hero=null}
     const car=reuse?this.spare.car:model(id,false,this.paintScale,parts,!freeDrive);
     if(this.hero){this.hero.removeFromParent();this.spare={look:this.look,car:this.hero}}
     if(freeDrive&&this.detail&&this.renderer.setRenderTarget)car.traverse(obj=>{
       const m=obj.material;
       if(m?.userData.coated)polishCar(m,this)
     });
     this.look=look;this.id=id;this.hero=car;this.root.add(car);this.refreshed=-Infinity;
   }
 }
 size(racing=false){
   const ratio=renderScale(racing,this.quality);
   const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
   if(this.el.width!==w||this.el.height!==h)this.renderer.setSize(w,h,false);
   this.cam.aspect=innerWidth/innerHeight;
 }
 grid(r){
   for(let o of this.rivals)free(o);
   this.rivals=r.bots.map(b=>{let m=r.free&&b.remote&&this.detail?model(b.id,false,this.detail===2?4:2,b.style):model(b.id,true,1,b.style,!r.free);if(!m.userData.puff)exhaustTrail(m);this.root.add(m);return m});
   this.driving=true;this.refreshed=-Infinity;this.quality=1;this.key.intensity=.74;this.size(true);
 }
 pose(car,s,x,yaw=0){
   const a=this.tr.at(s,x);car.position.set(a.x,0,a.z);car.rotation.y=a.yaw+yaw;return a
 }
 bank(car,roll){
   car.rotation.z=roll;
   // Let the sprung body roll while both axles and their shadow stay level.
   const contact=car.userData.contact;
   if(!contact)return;
   contact.rotation.set(-Math.PI/2,0,-roll,'ZXY');
   for(const {position:p,userData:{radius}} of car.userData.wheels){
     p.y=(radius-p.x*Math.sin(roll))/Math.cos(roll)
   }
 }
 render(){
   filmClock.value=this.driving?this.world.userData.time.value:(globalThis.performance?.now()??Date.now())*.001;
   const c=this.cam,p=this.hero.position;
   c.updateProjectionMatrix();
   this.world.userData.forest(c.position.x,c.position.z,this.quality,c,this.driving&&this.cameraMode==='seat');
   this.sky.position.set(c.position.x,312,c.position.z);
   for(const group of this.world.userData.stands){
     const dist=group.boundingSphere.center.distanceTo(c.position);
     group.visible=dist<Math.min(180,2.4/this.tr.fog+28);
     group.count=dist>96?Math.floor(group.userData.capacity*.53):group.userData.capacity
   }
   this.sun.position.copy(p).add(new T.Vector3(12,this.index===1?9:17,20));this.sun.target.position.copy(p);
   const u=this.world.userData.projectors;
   u.mirrorOn.value=0;
   if(this.tr.precip>0&&this.renderer.setRenderTarget){
     const time=this.world.userData.time.value;
     if(time<this.refreshed||this.driving&&time-this.refreshed>=(this.quality<.75?.055:.031)||this.refCamera!==c.near||this.refAspect!==c.aspect||Math.abs(this.refFov-c.fov)>1.5||this.refAngle!==this.cameraMode||time===0){
     this.refreshed=time;this.refCamera=c.near;this.refAspect=c.aspect;this.refFov=c.fov;this.refAngle=this.cameraMode;
     const rc=this.reflectCam;
     rc.copy(c);rc.layers.set(0);rc.position.y*=-1;
     rc.quaternion.set(-c.quaternion.x,c.quaternion.y,-c.quaternion.z,c.quaternion.w);
     rc.updateMatrixWorld();u.mirrorVP.value.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse);
     this.renderer.shadowMap.autoUpdate=false;
     this.renderer.setRenderTarget(this.mirror);
     this.renderer.render(this.root,rc);
     this.renderer.setRenderTarget(null);this.renderer.shadowMap.autoUpdate=true;
     }
     u.mirrorTex.value=this.mirror.texture;u.mirrorOn.value=1
   }
   const time=this.world.userData.time.value;
   const shadow=this.renderer.shadowMap;
   shadow.autoUpdate=time===0||!this.sunTick||this.driving&&(time<this.sunTick||time-this.sunTick>=(this.quality<.8?.042:.017));
   if(shadow.autoUpdate)this.sunTick=time;
   this.renderer.render(this.root,c);shadow.autoUpdate=true
 }
 menu(angle=0){
   if(this.driving||this.previewLook!==this.look||this.angle!==angle||this.previewScene!==this.world){
     this.sunTick=null;this.refreshed=Infinity;
     this.previewLook=this.look;this.previewScene=this.world
   }
   this.world.userData.bendRails(null);
   if(this.hero.userData.damageKey)dentMesh(this.hero,{id:this.id,dents:[0,0,0,0]});
   this.driving=false;this.cam.near=.075;this.quality=1;this.angle=angle;this.rivals.forEach(m=>m.visible=false);
   this.key.intensity=1.48;this.root.fog.density=this.tr.fog;
   this.world.userData.projectors.lightPower.value.set(0,0);
   this.world.userData.advance((globalThis.performance?.now()??Date.now())*.001,null,null,this.previewBudget||1);
   this.hero.userData.lamp.emissiveIntensity=this.hero.userData.fogLamp.emissiveIntensity=0;this.bank(this.hero,0);for(let wheel of this.hero.userData.wheels)wheel.rotation.set(0,0,0);
   this.size();
   const c=this.cam,a=c.aspect,portrait=a<1,ang=.94+angle;
   const o=this.pose(this.hero,-105,0);
   this.hero.rotation.y=angle;
   this.hero.userData.brake.emissiveIntensity=.45;this.hero.userData.puff(0);
   const dist=this.id===24?9.8:this.id>=20?8.52:8;
   c.position.set(o.x-dist*Math.sin(.94),2.02,o.z-dist*Math.cos(.94));
   c.lookAt(o.x,this.id>=20?streetSpecs[this.id-20][11]*.44:.52,o.z);
   c.clearViewOffset();
   c.fov=360/Math.PI*Math.atan((portrait?.46:Math.max(.61,a*.284))/a);
   c.setViewOffset(innerWidth,innerHeight,-(portrait?.05:.202)*innerWidth,-(portrait?.047:.006)*innerHeight,innerWidth,innerHeight);
   this.render()
 }
 drive(r,brake,high){
   const c=this.cam,car=this.hero,tr=this.tr,p=this.pose(car,r.s,r.x,-r.angle);
   this.world.userData.advance(r.time+(r.time?0:(typeof count==='number'?-count:0)),r,p,this.quality);
   this.root.fog.density=tr.fog*(r.fogs?.69:1);
   this.key.intensity=.74*tr.light;
   const u=this.world.userData.projectors;
   u.lightOrigin.value.set(p.x+Math.sin(r.head)*2.12,car.userData.lightX,p.z-Math.cos(r.head)*2.12);
   u.lightDir.value.set(Math.sin(r.head),-Math.cos(r.head));
   u.lightPower.value.set(r.lights?1:0,r.fogs?1:0);
   car.userData.lamp.emissiveIntensity=r.lights?4:0;car.userData.fogLamp.emissiveIntensity=r.fogs?4:0;
   this.bank(car,-r.steer*.012);car.userData.puff(r.time,r);
   car.userData.brake.emissiveIntensity=(brake||r.hand)?5:.45;
   for(let w of car.userData.wheels){
     w.rotation.order='YXZ';w.rotation.x=-r.s/.36;
     if(w.position.z<0)w.rotation.y=-r.steer*.24
   }
   this.cameraMode=high;
   const inside=high==='seat';
   r.bots.forEach((b,i)=>{
     let m=this.rivals[i],delta=wrap(b.s-r.s+tr.L/2,tr.L)-tr.L/2;
     m.visible=!b.finish&&!b.dnf&&delta>(inside||this.orbit?-180:-30)&&delta<295;
     if(!m.visible)return;
     this.pose(m,b.s,b.x,b.remote?-b.angle:-(b.bodyTurn||0)*.012-(b.drift||0));
     m.userData.puff?.(r.time,b);m.userData.brake.emissiveIntensity=b.brake?5:.45;
     m.userData.lamp.emissiveIntensity=b.lights?4:0;m.userData.fogLamp.emissiveIntensity=b.fogs?4:0;
     this.bank(m,b.remote?0:(b.drift||0)*.1);
     for(let w of m.userData.wheels){
       w.rotation.order='YXZ';w.rotation.x=-b.s/.36;
       if(w.position.z<0&&!b.remote)w.rotation.y=(b.drift||0)*.79-(b.steering||0)*.012
     }
   });
   const speed=r.v/90+(r.boosting?.39:0),portrait=c.aspect<1,far=high||portrait;
   const dist=(far?(high?10.3:8.8):6.25)+.38*speed;
   const yaw=r.head+r.slip*.33+(inside?0:this.orbit||0),noise=r.impact*.045+(Math.abs(r.x)>7.55?.018*speed:.003*speed);
   const bob=Math.sin(r.time*37)*.31+Math.sin(r.time*23)*.18;
   this.world.userData.bendRails(r,yaw,inside);
   if(gridWear.has(r)||car.userData.damageKey)dentMesh(car,{id:r.id,dents:gridWear.get(r)?.body||[0,0,0,0]});
   c.clearViewOffset();c.near=.075;
   if(inside){
     const y=cockpits[r.id][0]+noise*bob*.51;
     c.near=r.id===17?1.19:r.id===8?.54:.65;
     c.fov=(portrait?78:68)+4*speed;
     c.position.set(p.x+.04*Math.sin(yaw),y,p.z-.04*Math.cos(yaw));
     c.rotation.set(-.122,-yaw,-r.steer*speed*.022,'YXZ');
     this.render();rearCameras(this,r,p);return
   }
   c.fov=(far?55:53)+7*speed;
   c.position.set(p.x-dist*Math.sin(yaw),(far?3.5:2.3)+noise*bob,p.z+dist*Math.cos(yaw));
   c.rotation.order='YXZ';
   c.rotation.set(far?-.203:-.173,-yaw,-r.steer*speed*.025+noise*Math.sin(r.time*31)*.09);
   if(this.orbit){
     c.lookAt(p.x,.55,p.z);
     // Keep a fence behind the camera's near plane on the outer side
     // of a parked car. Allow room for the full car at oblique angles.
     const side=-Math.sin(yaw+tr.at(r.s).yaw);
     if(Math.abs(r.x+dist*side)>11.22){
       const gap=(11.22-Math.sign(side)*r.x)/Math.abs(side);
       c.near=clamp(dist-gap+.28,.075,dist-1.42-1.42*Math.abs(Math.cos(yaw-r.head)))
     }
   }
   this.render()
 }
}

// A local cubemap shows the real roadside skyline in the lacquer. Update
// one face at a time in motion, with the subject removed from the capture.
function studioReflections(v,t){
 if(!v.detail||!v.renderer.setRenderTarget||!v.hero)return;
 const p=v.hero.position,reset=!v.probeAt||v.probeAt.distanceToSquared(p)>3200||t<v.probeTime;
 if(!reset&&(t-v.probeTime<(v.detail===2?.048:.09)*(v.quality<.76?2.4:1)||!v.driving&&v.probeAt.distanceToSquared(p)<1))return;
 if(!v.probe){
   const buffer=new T.WebGLCubeRenderTarget(v.detail===2?384:192);
   const cube=new T.CubeCamera(.35,3800,buffer);
   cube.coordinateSystem=T.WebGLCoordinateSystem;cube.updateCoordinateSystem();
   v.probe={cube,buffer};(v.streetMap??={}).value=buffer.texture
 }
 const {cube,buffer}=v.probe;
 cube.position.copy(p);cube.position.y+=1.02;cube.updateMatrixWorld(true);
 const renderer=v.renderer,auto=renderer.shadowMap.autoUpdate,prior=renderer.getRenderTarget();
 const before=v.hero.visible;
 renderer.shadowMap.autoUpdate=false;v.hero.visible=false;
 try{
   for(let j=0;j<(reset?6:1);j++){
     const side=v.probeSide++%6;
     renderer.setRenderTarget(buffer,side);
     renderer.render(v.root,cube.children[side])
   }
 }finally{v.hero.visible=before;renderer.setRenderTarget(prior);renderer.shadowMap.autoUpdate=auto}
 v.probeAt=p.clone();v.probeTime=t;
}

function polishCar(m,view){
 if(m.userData.polished)return; m.userData.polished=true;
 const prev=m.onBeforeCompile,prior=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>prior+':lacquer17';
 m.onBeforeCompile=function(shader,gl){
   prev.call(this,shader,gl);
   shader.uniforms.street=(view.streetMap??={value:null});
   shader.vertexShader='varying vec3 panelPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panelPoint=position;');
   shader.fragmentShader='varying vec3 panelPoint; uniform samplerCube street;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 cell=floor(panelPoint*1490.);
      float wear=sin(19.*cell.y+floor(cell.z*.14)*.37)*sin(cell.x*.02+cell.y*.31);
      float flakes=fract(sin(dot(mod(cell,300.),vec3(13.13,71.5,17.33)))*17132.21);
      float detailFade=1.-smoothstep(.0008,.0045,length(fwidth(panelPoint)));
      roughnessFactor=clamp(roughnessFactor+((flakes-.5)*.105+.078*smoothstep(.92,1.,wear))*detailFade,.085,.52);
    `)
    .replace('#include <opaque_fragment>',`
      vec3 eyeRay=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eyeRay,normal),viewMatrix);
      vec3 reflected=textureCube(street,ray).rgb;
      float grazing=pow(1.-clamp(dot(eyeRay,normal),0.,1.),3.);
      outgoingLight=mix(outgoingLight,reflected*(.72+.28*diffuseColor.rgb),.068+.26*grazing);
      outgoingLight+=reflectedLight.directSpecular*(.08*detailFade*pow(flakes,12.));
      #include <opaque_fragment>
    `)
 }
}
