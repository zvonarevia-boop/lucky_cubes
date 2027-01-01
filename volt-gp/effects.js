'use strict';
// Backing-store resolution is independent of CSS and device pixel ratio.
function renderScale(racing,quality) {
 const mode=typeof profile!=='undefined'?profile.renderMode:'4k';
 const w=innerWidth,h=innerHeight,major=Math.max(w,h),minor=Math.min(w,h);
 const target=mode==='hd'?1920:mode==='2k'?2560:3840,cap=Math.min(target/major,target*9/16/minor);
 if(mode==='4k'&&racing&&typeof profile!=='undefined'&&!profile.fixedGraphics)return cap*quality;
 if(mode!=='auto')return cap;
 return Math.min(cap,Math.max(devicePixelRatio||1,Math.min(2,cap)))*(racing?quality:1)
}
function standSites(tr){return [-49,-12,25,62,99,tr.L*.52,tr.L*.52+37]}
const shirts=[0xef253c,0x1380fa,0xffbb17,0xf6f5ee,0x13c4b8,0x273652,0xff6845,0x9ca6eb];
const skins=[0xffd0ad,0xe29b6b,0x945734,0x633924,0xffbc8b];
function standFans(tr,s){
 const r=randomSource(718+Math.floor(s)),fans=[],d=s<110?-1:1,base=tr.at(s,22*d);
 for(let row=0;row<9;row++)for(let j=0;j<39;j++){
   if(j===12||j===26||r()<.10)continue;
   const side=d*(row-4)*1.32,along=(j-19)*.924+r()*.13;
   fans.push({row,x:base.x+base.rx*side+base.rz*along,z:base.z+base.rz*side-base.rx*along,
    yaw:base.yaw-d*Math.PI/2+(r()-.5)*.49,y:2.48+row*.747,scale:.82+.19*r(),
    color:shirts[Math.floor(r()*shirts.length)],skin:skins[r()*skins.length|0],
    phase:r()*4.8+.21*j+.53*row,rate:4.2+r()*2.9,jump:.14+.33*r(),cap:r()>.42})
 }
 return fans
}
// One articulated mesh per seating section, with per-instance clothes, skin,
// build, jump height and timing. Limb targets are in the spectator's own frame.
function buildStand(root,tr,s,time) {
 const fans=standFans(tr,s),P=[],N=[],C=[],pose=[],indices=[],tags=[];
 function part(geom,x,y,z,material,color,up,rot=0,rot2=0){
   const start=P.length/3,co=new T.Color(color),at=geom.attributes.position,an=geom.attributes.normal;
   const spin=new T.Matrix4().makeRotationZ(rot),raised=new T.Matrix4().makeRotationZ(rot2);
   for(let j=0;j<at.count;j++){
     const v=new T.Vector3().fromBufferAttribute(at,j),a=v.clone().applyMatrix4(spin);
     P.push(x+a.x,y+a.y,z+a.z);N.push(...new T.Vector3().fromBufferAttribute(an,j).applyMatrix4(spin).toArray());
     if(up){v.applyMatrix4(raised);pose.push(v.x+up[0],v.y+up[1],v.z+up[2])}
     else pose.push(x+a.x,y+a.y,z+a.z);
     C.push(co.r,co.g,co.b);tags.push(material)
   }
   for(const i of geom.index.array)indices.push(start+i);geom.dispose()
 }
 const cube=(w,h,l)=>new T.BoxGeometry(w,h,l);
 const round=(w,h,l)=>new T.SphereGeometry(1,7,5).scale(w,h,l);
 part(new T.CylinderGeometry(.268,.20,.625,7).scale(1,1,.69),0,1.065,0,1,0xffffff);
 part(round(.169,.206,.167),0,1.594,.035,2,0xffffff);
 part(round(.178,.115,.18),0,1.708,.016,3,0xffffff);
 part(cube(.252,.033,.184),0,1.695,.18,3,0xffffff);
 part(cube(.309,.077,.025),0,1.61,.192,0,0x1e2736);
 part(cube(.215,.082,.022),0,1.21,.17,0,0xe6e5e0);
 for(const d of [-1,1]){
   part(cube(.168,.731,.21),d*.124,.449,0,0,0x242b3f,[d*.155,.474,.03],-d*.049,-d*.13);
   part(cube(.193,.126,.305),d*.146,.065,.044,0,0xdfdfdf,[d*.196,.082,.084]);
   part(cube(.153,.363,.16),d*.325,1.212,0,1,0xffffff,[d*.339,1.472,.012],d*.61,-d*.61);
   part(cube(.111,.327,.122),d*.481,1.127,.074,2,0xffffff,[d*.488,1.775,.049],-d*.49,-d*.32);
   part(round(.078,.098,.075),d*.566,1.26,.105,2,0xffffff,[d*.555,1.965,.083])
 }
 const geom=new T.BufferGeometry();
 for(const [key,arr,k] of [['position',P,3],['normal',N,3],['color',C,3],['cheer',pose,3],['partId',tags,1]])
   geom.setAttribute(key,new T.Float32BufferAttribute(arr,k));
 geom.setIndex(indices);
 for(const [label,vals] of [['kit',fans.flatMap(f=>new T.Color(f.color).toArray())],['skinTone',fans.flatMap(f=>new T.Color(f.skin).toArray())],['tempo',fans.flatMap(f=>[f.phase,f.rate,f.jump])]]){
   geom.setAttribute(label,new T.InstancedBufferAttribute(new Float32Array(vals),3))
 }
 const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=shader=>{
   shader.uniforms.uRaceTime=time;
   shader.vertexShader='uniform float uRaceTime; attribute vec3 cheer,kit,skinTone,tempo; attribute float partId;\n'+shader.vertexShader
    .replace('#include <color_vertex>','#include <color_vertex>\n'+`
     if(partId==1.)vColor.xyz*=kit;
     if(partId==2.)vColor.xyz*=skinTone;
     if(partId==3.)vColor.xyz*=tempo.x>3.?kit:vec3(.018,.012,.014);
    `).replace('#include <begin_vertex>',`
     float beat=uRaceTime*tempo.y+tempo.x;
     float hop=max(0.,sin(beat));
     vec3 transformed=mix(position,cheer,smoothstep(-.76,.83,sin(beat+.35)));
     transformed.y=transformed.y*(1.-.09*max(0.,-sin(beat)))+tempo.z*hop;
     transformed.x+=.057*sin(beat*.63)*position.y;
    `)
 };
 const group=new T.InstancedMesh(geom,m,fans.length),obj=new T.Object3D();
 group.name='Grandstand '+Math.round(s);
 fans.forEach((f,i)=>{
   obj.position.set(f.x,f.y,f.z);obj.rotation.y=f.yaw;obj.scale.setScalar(f.scale);
   obj.updateMatrix();group.setMatrixAt(i,obj.matrix)
 });
 group.computeBoundingSphere();group.boundingSphere.radius+=1;root.add(group);
 group.userData.capacity=fans.length;
 (root.userData.stands??=[]).push(group)
}
// Stable world-space precipitation. A tiled volume follows the camera only at
// its far boundary, with independent velocity, depth and perspective per drop.
function buildWeather(root,tr) {
 const time={value:0},motion={value:new T.Vector3()},spray={value:new T.Vector4()},sprayHue={value:new T.Color()};
 const rand=randomSource(711+tr.id),layers=[];
 root.userData.time=time;
 const uniforms={uTime:time,uMotion:motion,uSpray:spray,uHue:sprayHue,uHaze:{value:new T.Color(tr.haze)}};
 function layer(name,total,vs,fs){
   const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
   const seeds=new Float32Array(total*4);for(let i=0;i<seeds.length;i++)seeds[i]=rand();
   g.instanceCount=total;g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
   const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,
    vertexShader:`attribute vec4 seed;uniform float uTime;uniform vec3 uMotion;uniform vec4 uSpray;
    varying vec2 st;varying float opacity;
    void main(){st=uv;opacity=1.;${vs}}`,
    fragmentShader:`varying vec2 st;varying float opacity;uniform vec3 uHaze,uHue;uniform float uTime;
    void main(){if(opacity<=.002) discard;
      ${fs}
      #include <colorspace_fragment>
    }`
   });
   const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.layers.set(1);mesh.frustumCulled=false;mesh.renderOrder=5+layers.length;
   mat.forceSinglePass=true;layers.push([mesh,total]);root.add(mesh);return mesh
 }
 if(tr.fog>.009){
   // Wind-driven banks of haze cross the road at varying heights.
   layer('Mist',tr.id===3?108:64,`
     vec3 p=vec3(seed.x*162.+uTime*${tr.id===4?'4.5':'1.4'},seed.y*4.,seed.z*162.+uTime*.65);
     p.xz=mod(p.xz-cameraPosition.xz+81.,162.)-81.+cameraPosition.xz;
     vec4 mv=viewMatrix*vec4(p,1.);
     mv.xy+=position.xy*vec2(23.+seed.w*24.,4.+seed.w*5.);
     opacity=smoothstep(4.,15.,-mv.z)*(1.-smoothstep(47.,77.,-mv.z))*${tr.id===3?'.24':tr.id===4?'.14':'.085'};
     gl_Position=projectionMatrix*mv;`,
    `vec2 q=st*2.-1.;q.y+=sin(q.x*8.+uTime*.7)*.09;
     float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(uHaze,a*a*opacity);`)
 }
 if(tr.precip){
   const snow=tr.precip<0;
   for(const [extent,amount] of [[40,4300],[160,14200]]){
     layer((snow?'Snow ':'Rain ')+extent,Math.floor(amount*Math.abs(tr.precip)),`
       float size=${extent}.;
       float t=uTime*(.75+seed.w*.5);
       vec3 wind=vec3(${snow?'1.16,-2.36,.74':'-3.68,-22.,.91'});
       vec3 p=vec3(seed.x*size,seed.y*19.,seed.z*size)+wind*t;
       ${snow?'p.x+=sin(t*1.6+seed.z*36.)*.79;p.z+=cos(t*1.9+seed.x*48.)*.75;':''}
       p.xz=mod(p.xz-cameraPosition.xz+size*.5,size)-size*.5+cameraPosition.xz;
       p.y=mod(p.y,19.);
       float dist=length(p-cameraPosition);
       opacity=(1.-smoothstep(size*.37,size*.5,dist))*smoothstep(${extent===40?'1.,3.':'12.,19.'},dist)*(.28+seed.w*.58);
       vec4 mv=viewMatrix*vec4(p,1.);
       ${snow?`mv.xy+=position.xy*(.018+seed.w*.041+dist*.0017);`:`
        vec3 streak=(wind-uMotion)*(.009+seed.x*.01);
        vec3 side=normalize(cross(streak,cameraPosition-p));
        mv=viewMatrix*vec4(p+side*position.x*(.009+dist*.0016)-streak*position.y,1.);
        opacity*=.52;`}
       gl_Position=projectionMatrix*mv;`,
     snow?`float a=1.-smoothstep(.19,.5,length(st-.5));gl_FragColor=vec4(vec3(.94,.97,1.),opacity*a);`:
       `float a=(1.-abs(st.x*2.-1.))*(1.-st.y*st.y);gl_FragColor=vec4(vec3(.62,.81,1.),a*opacity);`)
   }
   if(!snow)layer('Rain impacts',1450,`
      float cycle=fract(seed.y+uTime*3.3);
      vec2 p=mod(seed.xz*32.-cameraPosition.xz+16.,32.)-16.;
      opacity=(1.-smoothstep(9.,16.,length(p)))*(1.-cycle)*.49;
      p+=cameraPosition.xz+position.xy*(cycle*.34+.05);
      gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.048,p.y,1.);`,
     `float a=1.-smoothstep(.025,.076,abs(length(st-.5)-.38));gl_FragColor=vec4(vec3(.57,.76,.98),a*opacity);`)
 }
 const plume=layer('Wheel spray',360,`
     float life=fract(seed.w+uTime*2.15);
     vec2 forward=vec2(sin(uSpray.z),-cos(uSpray.z)),side=vec2(-forward.y,forward.x);
     vec2 p=uSpray.xy+side*sign(seed.x-.5)*(.82+life*seed.y*1.4)-forward*(1.68+life*(1.87+seed.z*3.3));
     vec4 mv=viewMatrix*vec4(p.x,.08+life*(1.-life)*(seed.y*3.5+.5)*max(1.,uSpray.w),p.y,1.);
     mv.xy+=position.xy*(.025+life*seed.x*.36)*max(1.,uSpray.w);
     opacity=(1.-life)*uSpray.w*.59;
     gl_Position=projectionMatrix*mv;`,`
     float a=max(0.,1.-length(st-.5)*2.);gl_FragColor=vec4(uHue,a*opacity);`);
 plume.visible=false;
 root.userData.advance=(t,r,car,q=1)=>{
   time.value=t;
   const speed=r?.v||0,head=r?.head||0;
   motion.value.set(speed*Math.sin(head),0,-speed*Math.cos(head));
   const mud=r?.hazard==='mud'||Math.abs(r?.x||0)>7.55;
   plume.visible=!!(speed>4&&(mud||tr.precip||r.hazard||r.hand));
   if(plume.visible){
     spray.value.set(car.x,car.z,head,Math.min(1,speed/27)*(r.hazard==='water'?1+Math.min(1.25,speed/46):mud||r.hazard||r.hand?1:.49));
     sprayHue.value.set(mud?0x93603d:0xc2dcf6)
   }
   for(const [mesh,total] of layers)mesh.geometry.instanceCount=Math.floor(total*Math.min(1,q*q+.13))
 }
}
// Project paired dipped beams onto real world surfaces. The low vertical
// cutoff keeps even the wide amber beam below the tops of the barriers.
function roadLight(root,tr){
 const u={lightOrigin:{value:new T.Vector3()},lightDir:{value:new T.Vector2()},lightPower:{value:new T.Vector2()},
   mirrorTex:{value:null},mirrorVP:{value:new T.Matrix4()},mirrorOn:{value:0},wetTime:root.userData.time};
 root.userData.projectors=u;
 return function coat(material,asphalt=false){
   const wet=asphalt&&tr.precip>0;
   material.customProgramCacheKey=()=>wet?'reflecting':'lit';
   material.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,u);
     shader.vertexShader='varying vec3 roadPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n roadPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
     shader.fragmentShader=`
       varying vec3 roadPoint;
       uniform vec3 lightOrigin;
       uniform vec2 lightDir,lightPower;
       uniform sampler2D mirrorTex;
       uniform mat4 mirrorVP;
       uniform float mirrorOn,wetTime;
       float pencil(float outwards,float dist,float width,float reach){
         float edge=abs(outwards)/width;
         return (1.-smoothstep(.15,1.,edge))*smoothstep(0.,2.6,dist)*(1.-smoothstep(reach*.36,reach,dist));
       }
     `+shader.fragmentShader.replace('#include <opaque_fragment>',`
       ${wet?`
         if(mirrorOn>.5){
           vec4 coord=mirrorVP*vec4(roadPoint,1.);
           vec2 st=coord.xy/coord.w*.5+.5;
           float grain=diffuseColor.r-.085;
           float wetness=sin(roadPoint.x*1.1+roadPoint.z*.45)+sin(roadPoint.z*2.7-roadPoint.x*.28)+sin(roadPoint.z*.67);
           st.y+=grain*.105+.0018*sin(roadPoint.x*46.+wetTime*5.+roadPoint.z*31.);
           vec3 refl=texture2D(mirrorTex,st).rgb;
           refl+=texture2D(mirrorTex,st+vec2(.0007,.005)).rgb+texture2D(mirrorTex,st-vec2(.0007,.005)).rgb;
           float grazing=1.-abs(normalize(cameraPosition-roadPoint).y);
           float k=clamp(.14+.34*grazing+.084*wetness-grain,.065,.69);
           outgoingLight=mix(outgoingLight*.63,refl/3.,k);
         }
       `:''}
       vec2 rel=roadPoint.xz-lightOrigin.xz;
       float d=dot(rel,lightDir);
       if(d>0.&&d<67.&&roadPoint.y<.76){
         float lateral=abs(dot(rel,vec2(-lightDir.y,lightDir.x)));
         float delta=abs(lateral-lightOrigin.y);
         float mainBeam=pencil(delta,d,.53+d*.184,65.)*lightPower.x;
         float fogBeam=pencil(delta,d,1.05+d*.47,24.)*lightPower.y;
         vec3 beam=vec3(.69,.85,1.)*mainBeam+vec3(1.,.61,.17)*fogBeam;
         outgoingLight+=beam*(.076+diffuseColor.rgb*1.67)*(1.-smoothstep(.12,.75,roadPoint.y));
       }
       #include <opaque_fragment>
     `)
   };return material
 }
}
function buildHazards(root,tr,coat){
 const dots=[],rnd=randomSource(480+tr.id);
 const add=(s,x,w,h,color,y=.009)=>{
   const p=tr.at(s,x);dots.push([p.x,y,p.z,w,h,rnd()*tau,color])
 };
 // Discontinuous marbles, dirt and grit cluster by braking zones and puddles.
 for(let i=0;i<tr.L/16;i++){
   const pos=rnd()*tr.L,side=rnd()<.5?1:-1,x=side*(rnd()<.7?5.4+rnd()*1.9:rnd()*5);
   for(let j=0;j<52;j++){
     const rad=.009+Math.pow(rnd(),2)*.054;
     add(pos+(rnd()-.5)*8,x+(rnd()+rnd()-1)*1.6,rad,rad*(1+rnd()*1.7),rnd()<.18?0x887968:0x28252a)
   }
 }
 for(const patch of tr.patches){
   const {s,x,w,l,kind}=patch,wat=kind==='water',frozen=kind==='ice';
   const a=tr.at(s,x);
   let geom;
   if(wat){
     const points=[],indices=[],cols=[];
     for(let i=0;i<=72;i++){
       const u=i/36-1,[lo,hi]=shore(patch,u);
       for(let j=0;j<5;j++){
         const pt=tr.at(s+u*l,mix(lo,hi,[0,.034,.43,.973,1][j]));
         points.push(pt.x-a.x,0,pt.z-a.z);
         const edge=j===0||j===4,shade=edge?.68:.27+.033*Math.sin(u*19);
         cols.push(shade*.54,shade*.83,shade*1.12);
         const k=i*5+j;if(j&&i)indices.push(k-6,k-5,k,k-6,k,k-1)
       }
     }
     geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
     geom.setAttribute('color',new T.Float32BufferAttribute(cols,3));geom.setIndex(indices)
   }else{
     geom=new T.CircleGeometry(1,72);const pos=geom.attributes.position;
     for(let i=1;i<=72;i++){
       let u=pos.getX(i),v=pos.getY(i),f=1-(rnd()*.18);
       const pt=tr.at(s+v*f*l,x+u*f*w);pos.setXYZ(i,pt.x-a.x,0,pt.z-a.z)
     }
     pos.setXYZ(73,pos.getX(1),0,pos.getZ(1))
   }
   geom.computeVertexNormals();
   const material=coat(new T.MeshStandardMaterial({color:wat?0xffffff:frozen?0xcadff6:0x623619,vertexColors:wat,metalness:wat?.38:.1,roughness:wat?.042:frozen?.23:1,transparent:true,opacity:wat?.72:.9,side:T.DoubleSide}),wat);
   material.forceSinglePass=true;
   const mesh=new T.Mesh(geom,material);mesh.position.set(a.x,.019,a.z);root.add(mesh);mesh.layers.set(1);
   for(let j=0;j<(wat?64:202);j++){
      const z=2*rnd()-1,dx=(2*rnd()-1)*Math.sqrt(1-z*z),v=wat?.048:.09;
      add(s+z*l*(wat?.9:1.32),x+dx*w*(wat?.9:1.37),.012+rnd()*v,.018+rnd()*v*1.56,wat||frozen?0xd4e8f4:rnd()<.6?0x42281b:0x8a5836,.026)
   }
 }
 const detail=new T.InstancedMesh(new T.CircleGeometry(1,6).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.66}),dots.length);
 const ob=new T.Object3D();
 dots.forEach(([x,y,z,w,h,ang,col],i)=>{
   ob.position.set(x,y,z);ob.rotation.y=ang;ob.scale.set(w,1,h);ob.updateMatrix();
   detail.setMatrixAt(i,ob.matrix);detail.setColorAt(i,new T.Color(col))
 });
 detail.layers.set(1);root.add(detail)
}
function weatherFX(r){
 // Only the impact flash belongs to the HUD.
 $('fx').style.boxShadow=r.impact>.5?'inset 0 0 '+Math.round(r.impact*40)+'px #ff493db0':'none'
}

// Project each burning engine into the current camera. Sprites are built
// only after a severe impact. Ballistic sparks and smoke use race time.
let fireTiles;
function fireArt(){
 if(fireTiles)return fireTiles;
 fireTiles=[['#fffcd6','#ffd337ee','#ff570ca8','#d52c0014'],['#ffffff','#fff096','#ff6300cb','#b4120011'],['#373337bd','#29282ac7','#2d2b2c64','#382f2a0a']].map((palette,i)=>{
   const c=canvas(128,128),rand=randomSource(19+i);
   const v=c.createRadialGradient(64,68,1,64,64,63);
   palette.forEach((s,j)=>v.addColorStop([0,.27,.68,.99][j],s));v.addColorStop(1,'#00000000');
   c.fillStyle=v;c.fillRect(0,0,128,128);
   for(let j=0;j<21;j++){
     const a=j*2.4,rad=12+rand()*30;
     glow(c,64+Math.cos(a)*rad,64+Math.sin(a)*rad,10+rand()*13,palette[i===2?2:1])
   }
   return c.canvas
 });
 return fireTiles
}
function drawCrash(view,r,el,camera){
 const hit=burning(r,r.time)||r.bots.some(o=>burning(o,r.time));
 if(!hit){if(!el.hidden)el.hidden=true;return}
 const W=Math.round(1300*innerWidth/innerHeight),H=1300;
 if(el.width!==W||el.height!==H){el.width=W;el.height=H}
 el.hidden=false;
 const c=el.getContext('2d'),[flame,flash,smoke]=fireArt(),inside=camera==='seat';
 c.clearRect(0,0,W,H);
 const drivers=[...r.bots,r];
 for(const o of drivers){
   if(!burning(o,r.time)||o.dnf)continue;
   const self=o===r,t=r.time-o.hitAt,age=t-1.23;
   let x=W/2,y=H*(inside?.55:.71),size=H*.21;
   if(self&&inside)size=H*.168;
   else if(view.cam){
     const pos=r.tr.at(o.s-1,o.x);
     const projected=new T.Vector3(pos.x,.6,pos.z).project(view.cam);
     if(projected.z>1||projected.z<0)continue;
     x=(.5+.5*projected.x)*W;y=(.5-.5*projected.y)*H;
     const dist=Math.hypot(view.cam.position.x-pos.x,view.cam.position.z-pos.z);
     size=Math.min(.38*H,H*.99/Math.max(1,dist))
   }else if(!self){
     const back=inside?0:camera?10.6:W<H?8.85:6.25,origin=r.tr.at(r.s,r.x),p=r.tr.at(o.s-1,o.x);
     const dx=p.x-origin.x,dz=p.z-origin.z,cs=Math.cos(r.head),sn=Math.sin(r.head),dep=dx*sn-dz*cs+back;
     if(dep<.4)continue;size=H*(inside?.742:.91)/dep;
     x+=(dx*cs+dz*sn)*size;y=(inside?.407:.32)*H+((inside?1:camera||W<H?3.5:2.3)-.52)*size
   }
   const seed=randomSource(204+o.id);
   c.save();c.translate(x,y);c.scale(size,size);
   const puff=(pic,X,Y,w,h,A)=>{c.globalAlpha=clamp(A,0,1);c.drawImage(pic,X-w/2,Y-h/2,w,h)};
   for(let j=0;j<28;j++){
     const f=(t*.59+seed())%1,a=seed()*tau,b=seed()*2-1;
     const k=(.22+f*1.63)*(age<0?1:1.75);
     puff(smoke,b*(.28+f*.79)+Math.sin(a+t)*.25,-f*2.9,k,k,Math.min(t*4,1-f,(2.6-t)*1.1))
   }
   c.globalCompositeOperation='lighter';
   for(let j=0;j<28;j++){
     const f=(t*(1.9+seed())+seed())%1,b=seed()*2-1;
     const h=.29+seed()*.68;
     puff(flame,b*(.53-.26*f)+Math.sin(t*13+j)*.11,-f*(1+seed()*.78),h*(1-f*.62),h*1.76,(1-f)*Math.min(t*6,1,(1.93-t)*2)*.8)
   }
   if(age>0){
     const wave=1-Math.exp(-age*12);
     for(let j=0;j<19;j++){
       const a=seed()*tau,len=wave*(.51+seed()*1.7),d=wave*(.99+seed()*2.31);
       puff(j<4?flash:flame,Math.cos(a)*len,Math.sin(a)*len*.79-age*1.2,d,d,Math.exp(-age*4.4))
     }
     c.globalAlpha=clamp(1-age*1.28,0,1);c.lineWidth=.014;c.strokeStyle='#ffb136';c.beginPath();
     for(let i=0;i<78;i++){
       const a=seed()*tau,v=2+seed()*7,U=Math.cos(a)*v,V=Math.sin(a)*v-2;
       const Y=V*age+age*age*4;
       c.moveTo(U*age,Y);c.lineTo(U*(age-.039),Y-(V+age*8)*.039)
     }
     c.stroke()
   }
   c.restore()
 }
}
