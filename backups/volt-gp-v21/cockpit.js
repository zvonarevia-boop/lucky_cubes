'use strict';
// Driver eye height, steering wheel style, accent, screen style, grip span,
// wheel travel and seat trim are individual to each chassis.
const cockpits=Array(8).concat([
 [1.122,'wood','#edd09b',3,249,.79,'#b11127'],
 [1.008,'classic','#edbf67',3,235,.72,'#1b2029'],
 [.974,'arc','#16ecfa',0,234,.62,'#0e626e'],
 [.948,'wing','#89dcff',2,246,.68,'#085d99'],
 [.971,'square','#81f940',1,241,.66,'#246f4a'],
 [.99,'wing','#d3e2ff',1,238,.64,'#1744ac'],
 [.967,'arc','#09fce2',2,234,.71,'#788d9c'],
 [.954,'square','#ff4931',1,232,.7,'#af3020'],
 [.962,'wing','#ff982c',0,230,.72,'#f57812'],
 [1.027,'gt','#32beff',4,246,.66,'#145794']
]);
for(const i of streetIds){
 const s=streetSpecs[i-20];
 cockpits[i]=[s[10]+.249,'gt',s[2],i%3,223+i%5*7,.67+i%4*.06,s[3]]
}
function cabinMirrors(w,h,id){
 const old=id===8||id===9,gt=id===17||id>=20,slim=w<h;
 const width=Math.round(Math.min(w*(slim?.276:.186),h*(old?.264:.326)));
 const height=Math.round(width/(old?2.16:gt?2.61:2.48));
 const pad=Math.round(w*(slim?.04:gt?.048:old?.092:.07)),y=Math.round(h*(slim?.48:gt?.472:old?.428:.415));
 return [-1,1].map(side=>({side,x:side===1?w-pad-width:pad,y,width,height}))
}
// WebGL mirrors are two rear cameras, not a crop of the main view. Keep the
// projection right-handed and flip each texture in the final display pass.
function rearCameras(view,r,origin){
 const renderer=view.renderer;
 if(!renderer.setRenderTarget)return;
 const W=view.el.width,H=view.el.height;
 if(!view.rear){
   const lens=new T.PerspectiveCamera(33,2.4,.15,1500);lens.layers.enable(1);
   const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2);
   eye.position.z=1;
   const targets=[0,1].map(()=>new T.WebGLRenderTarget(704,288));
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({depthTest:false,depthWrite:false,map:targets[0].texture}));
   for(const target of targets){target.texture.repeat.x=-1;target.texture.offset.x=1}
   screen.add(quad);view.rear={lens,screen,eye,targets,quad,refresh:-1e9}
 }
 const rear=view.rear,{lens,screen,eye,targets,quad}=rear,ts=r.time||(typeof count==='number'?-count:0);
 const fresh=ts-rear.refresh>=1/25||ts<rear.refresh||rear.serial!==r.serial||rear.head!==r.head&&Math.abs(rear.head-r.head)>.03;
 const saved=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,ref=view.world.userData.projectors.mirrorOn;
 const wet=ref.value;
 view.hero.visible=false;ref.value=0;renderer.shadowMap.autoUpdate=false;
 try{
   for(const [j,m] of cabinMirrors(W,H,r.id).entries()){
     const d=m.side,head=r.head;
     if(fresh){
       lens.position.set(origin.x+.66*d*Math.cos(head),(origin.y||0)+cockpits[r.id][0]-.046,origin.z+.66*d*Math.sin(head));
       lens.aspect=m.width/m.height;
       lens.rotation.set(-.064-(r.free?view.hero.rotation.x:0),Math.PI-head+d*.225,0,'YXZ');
       lens.updateProjectionMatrix();renderer.setRenderTarget(targets[j]);renderer.autoClear=true;
       renderer.render(view.root,lens);renderer.setRenderTarget(null)
     }
     renderer.autoClear=false;renderer.setViewport(m.x,H-m.y-m.height,m.width,m.height);
     quad.material.map=targets[j].texture;renderer.render(screen,eye)
   }
   if(fresh){rear.refresh=ts;rear.serial=r.serial;rear.head=r.head}
 }finally{
   renderer.setRenderTarget(null);renderer.setViewport(0,0,W,H);renderer.autoClear=saved;
   renderer.shadowMap.autoUpdate=shadow;view.hero.visible=true;ref.value=wet
 }
}
// Projection of the same reverse sightlines for browsers without WebGL.
function liteMirrors(view,r,origin){
 const {w,h,c,tr}=view;
 view.fronts??={};
 for(const m of cabinMirrors(w,h,r.id)){
   const d=m.side,W=m.width,H=m.height,f=H*1.68,mid=H*.40,angle=r.head-d*.225;
   const ox=origin.x+d*.66*Math.cos(r.head),oz=origin.z+d*.66*Math.sin(r.head),sn=Math.sin(angle),cs=Math.cos(angle);
   const project=(s,x,y)=>{
     const p=tr.at(s,x),dx=p.x-ox,dz=p.z-oz,z=dz*cs-dx*sn;
     if(z<.61)return null;
     return [W/2+(dx*cs+dz*sn)*f/z,mid+(.95-y)*f/z,f/z]
   };
   c.save();c.translate(m.x,m.y);c.beginPath();c.rect(0,0,W,H);c.clip();
   c.fillStyle=grad(c,0,0,0,mid,tr.sky[0],tr.haze);c.fillRect(0,0,W,H);
   c.fillStyle=tr.green;c.fillRect(0,mid,W,H);
   const traffic=r.bots.filter(b=>!b.dnf&&!b.finish).map(b=>({b,gap:wrap(r.s-b.s,tr.L)})).filter(o=>o.gap<144);
   for(let j=48;j>0;j--){
     const s=r.s-j*3,near=project(s,0,0),far=project(s-3,0,0);
     if(!near||!far)continue;
     const [x,y,t]=near,[u,v,g]=far;
     const strip=(a,b,color)=>polygon(c,[x+a*t,y+1,x+b*t,y+1,u+b*g,v,u+a*g,v],color);
     strip(-7.7,7.7,j%2?'#50555b':'#53575b');
     for(const side of [-1,1]){
       strip(7.5*side,7.8*side,'#fff');strip(7.8*side,8.64*side,(Math.floor(s/3)&1)?'#e33432':'#e6e9ed');
       const a=x+t*11.8*side,b=u+g*11.8*side;
       if(j%3===0)c.drawImage(view.tree,x+(16*side-3)*t,y-10*t,6*t,10*t);
       polygon(c,[a,y,a,y-t,b,v-g,b,v],j%4?'#575e6a':'#d3333a');
       if(j%2)c.fillRect(a,y-3*t,.096*t,2*t)
     }
     if(Math.floor(s/3)%33===0)strip(-7.6,7.6,'#676e73');
   }
   for(const {b} of traffic.sort((a,b)=>b.gap-a.gap)){
     const p=project(b.s,b.x,0);if(!p)continue;
     const B=p[2]*2.05;
     if(p[0]+B<0||p[0]-B>W)continue;
     if(!view.fronts[b.id]){
       view.fronts[b.id]=carSprite(b.id,Math.PI,true,212);view.upload(view.fronts,b.id)
     }
     const img=view.fronts[b.id];
     c.drawImage(img,p[0]-B/2,p[1]-B*.6,B,B*.65);
     if(b.lights)for(let q of [-1,1])glow(c,p[0]+q*B*.33,p[1]-B*.18,.12*B,'#dafbffd0')
   }
   c.globalAlpha=clamp(tr.fog*14,0,.57);c.fillStyle=tr.haze;c.fillRect(0,0,W,H);c.restore()
 }
}
// The cockpit uses a 1000-unit vertical coordinate system. Dashboard, wheel,
// visor and mirror bezels share the physical size of the active drawing buffer.
// Physical-scale, seamless woven fibres, brushed aluminium and perforated leather.
const fabricTiles=new Map();
function materialTile(c,type){
 if(!fabricTiles.has(type)){
   const tile=canvas(256,256),img=tile.createImageData(256,256),rand=randomSource(791);
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
     const off=4*(256*y+x),u=(x+y+256),v=(y-x+256);
     const across=((u>>4)+(v>>4))&1,d=across?v:u,b=across?u:v;
     const hole=((x+(y>>4)*8)%16-8)**2+(y%16-8)**2;
     const value=type==='weave'?10+across*6+19*Math.sin(Math.PI*(d%16)/16)+5*Math.sin(b*Math.PI/2):
       type==='hide'?hole<5?2:hole<10?69:35+rand()*20:
       type==='alloy'?106+Math.sin(y*7.7)*12+rand()*18:
       type==='wood'?62+12*Math.sin((x+y)*.24+2*Math.cos(x*.023))+rand()*16:36+rand()*41+6*Math.cos(d*2);
     img.data.set([value,value*1.04,value*1.08,255],off)
   }
   tile.putImageData(img,0,0);fabricTiles.set(type,tile.canvas)
 }
 const p=c.createPattern(fabricTiles.get(type),'repeat');
 if(typeof DOMMatrix!=='undefined')p.setTransform(new DOMMatrix().scale(.34));return p
}
// Numerically shade a toroidal steering rim once per car. Ring normals give
// the lacquer and leather independent grazing highlights under the skylight.
function rimSkin(r,rad,wood){
 const k=2.2,D=Math.ceil((rad+24)*2*k),C=canvas(D,D),img=C.createImageData(D,D),d=img.data;
 const rnd=randomSource(144);
 for(let y=0;y<D;y++)for(let x=0;x<D;x++){
   const X=(x-D/2)/k,Y=(y-D/2)/k,len=Math.hypot(X,Y),u=(len-rad)/19.5;
   if(Math.abs(u)>1)continue;
   const nz=Math.sqrt(1-u*u),nx=u*X/len,ny=u*Y/len,t=Math.atan2(Y,X);
   const v=Math.max(.08,.27+.53*nz-.54*ny-.21*nx),spec=Math.pow(Math.max(0,.82*nz-.56*ny-.11*nx),wood?44:12);
   const grain=wood?Math.sin(35*u+Math.sin(t*7)*1.8+Math.cos(14*u+t*4))*6+3*Math.sin(u*79+t*5):rnd()*12;
   const edge=(1-nz)**2*54,reflection=spec*(wood?142:37)+edge+Math.exp(-((ny+.32)**2)*240)*nz*(wood?41:10);
   const i=(y*D+x)*4;
   d[i]=((wood?139:20)+grain)*v+reflection;d[i+1]=((wood?65:23)+grain)*v+reflection;d[i+2]=((wood?29:27)+grain)*v+reflection*1.08;d[i+3]=255*clamp((1-Math.abs(u))*32,0,1)
 }
 C.putImageData(img,0,0);return C.canvas
}
function paintCabin(c,W,r,lite,baseOnly,rig){
 const [name,paint,trim,num]=r.cfg||cars[r.id],id=r.id;
 const [,style,led,layout,span,travel,suit]=cockpits[id];
 const gt=style==='gt',vintage=layout===3,wood=style==='wood',speed=Math.round(r.v*3.6),rpm=r.rpm;
 const frame=W*.5,unit=Math.min(1,W/(W<1000?1040:1220)),bank=r.steer*travel;
 const vert=(a,b,...colors)=>grad(c,0,a,0,b,...colors),horiz=(a,b,...colors)=>grad(c,a,0,b,0,...colors);
 const chrome=vert(650,890,'#b1bccb','#242a34','#d4e0ea','#60697a','#232732');
 const dark=vert(610,992,'#474e5c','#20232c','#070a11','#161923','#06070a');
 function shape(color,p,s,w=1){
   const path=new Path2D(p);if(color){c.fillStyle=color;c.fill(path)}
   if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(path)}
 }
 function box(x,y,w,h,rad,col,s,n=1){
   c.beginPath();c.roundRect(x,y,w,h,rad);
   if(col){c.fillStyle=col;c.fill()}
   if(s){c.strokeStyle=s;c.lineWidth=n;c.stroke()}
 }
 function arc(x,y,rad,a,b,col,lw){
   c.beginPath();c.arc(x,y,rad,a,b);c.lineWidth=lw;c.strokeStyle=col;c.stroke()
 }
 function disk(x,y,rad,col,s,lw=1){
   c.beginPath();c.arc(x,y,rad,0,tau);
   if(col){c.fillStyle=col;c.fill()}
   if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}
 }
 function label(t,x,y,size,color='#f5fbff',lim=500,face='Russo, Arial, sans-serif'){
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px '+face;c.fillText(t,x,y,lim)
 }
 function bolt(x,y,sz=5){
   disk(x,y,sz+1,'#080d13');disk(x,y,sz,vert(y-sz,y+sz,'#c7ced9','#4f5969','#22232b'));disk(x,y,sz*.4,'#0c1015')
 }
 function eachSide(fn){
   for(const side of [-1,1]){c.save();c.scale(side,1);fn(side);c.restore()}
 }
 c.save();c.translate(frame,0);c.lineJoin='round';c.lineCap='round';
 if(baseOnly){
   // The software path has no near-plane car mesh. Keep its cockpit view at
   // the same height as the 3D camera, including visible front suspension.
   if(lite){
     c.save();c.translate(0,W<900?55:0);c.scale(Math.min(1,W/1050),1);
     if(!gt)eachSide(()=>{
       for(let j=0;j<2;j++)shape(null,'M 99 '+(655+j*37)+' L 385 '+(590+j*51)+' L 241 '+(721+j*25),'#141923',14);
       const x=wood?418:434,wheelW=wood?116:183;
       box(x-wheelW/2,528,wheelW,324,52,horiz(x-wheelW/2,x+wheelW/2,'#090d14','#545760','#262932','#363944','#08090e'),'#070911',5);
       for(let j=0;j<6;j++)box(x+(j-2.5)*wheelW*.124,532,1.9,184,1,'#10131788');
       if([10,11].includes(id))box(x-wheelW*.55,518,wheelW*1.1,131,38,vert(518,648,led,paint,'#080e15'))
     });
     if(gt)eachSide(()=>{
       shape(vert(488,699,'#9bdefb',paint,'#025082','#080e15'),'M 222 705 Q 280 491 447 506 Q 570 518 680 688 Z');
       shape('#041322','M 325 638 Q 368 549 470 554 L 477 592 Z')
     });
     shape(horiz(-205,205,'#121622',paint,'#ffffff',paint,paint,'#10131c'),wood?
       'M-224 719 Q-210 517 0 518 Q210 517 224 719Z':'M-205 714 L-72 550 Q0 529 72 550 L205 714Z');
     if(!wood)shape(trim,'M-27 544 L27 544 L44 675 L-44 675Z');
     label(num,0,571,32,wood?'#fff':paint,85);c.restore()
   }
   if(gt){
     shape(vert(0,164,'#030508','#121824','#020405'),'M'+(-frame)+' 0H'+frame+'V174 Q0 -42 '+(-frame)+' 174Z');
     eachSide(()=>{
       shape(horiz(frame*.67,frame,'#050810','#424b56','#06080e','#131722'),'M'+(frame*.61)+' 0 Q'+frame+' 376 '+frame+' 781V0Z');
       shape(null,'M'+(frame*.611)+' 0 Q'+(frame*.967)+' 422 '+frame+' 780',led,4)
     })
   }else if(!vintage){
     const y=43+(id%4)*9;
     shape(null,'M'+(-frame-30)+' 449 Q'+(-frame*.69)+' '+(y-10)+' 0 '+y+' Q'+(frame*.69)+' '+(y-10)+' '+(frame+30)+' 449',vert(20,300,'#363d46','#080a10','#111721'),72);
     shape(null,'M'+(-frame-30)+' 444 Q'+(-frame*.69)+' '+(y-14)+' 0 '+(y-5)+' Q'+(frame*.69)+' '+(y-14)+' '+(frame+30)+' 444',paint,6);
     const pillar=W<970?8:14;
     shape(horiz(-pillar,pillar,'#020409','#39414b','#141821','#05070b'),'M-57 '+y+' Q-'+pillar+' 81 -'+pillar+' 180 L-'+(pillar*.58)+' 558 L-32 610 H32 L'+(pillar*.58)+' 558 L'+pillar+' 180 Q'+pillar+' 81 57 '+y+' Z')
   }
   // Laminated top lip, recessed carbon tub and stitched crash pads.
   const lip=gt?641:wood?617:id===9?642:606;
   const rim='M'+(-frame-20)+' 665 Q'+(-frame*.52)+' 599 '+(-204*unit)+' '+lip+' Q0 '+(lip-27)+' '+(204*unit)+' '+lip+' Q'+frame*.52+' 599 '+(frame+20)+' 665';
   const shell=rim+' V1030 H'+(-frame-20)+'Z';
   shape(materialTile(c,wood?'hide':'weave'),shell);
   shape(vert(585,975,'#090d14e5','#5f6e8242','#10131993','#020305dc'),shell);
   shape(null,rim,'#030508',42);shape(null,rim,wood?paint:materialTile(c,'weave'),32);
   shape(null,rim,vert(590,675,'#f3f5ff55','#ffffff18','#020409a6'),25);
   c.save();c.translate(0,-11);shape(null,rim,'#ffffff8a',2.2);c.translate(0,22);shape(null,rim,'#121215',6);c.restore();
   eachSide(()=>{
     const f=frame,t=f*.54;
     const side='M'+(t*.69)+' 1045 Q'+t+' 740 '+(f+32)+' 649V1045Z';
     shape('#07090d',side,'#07090e',24);
     shape(materialTile(c,gt?'hide':wood?'alloy':'weave'),side);
     shape(horiz(t*.7,f,'#04050be8','#49546139','#05070aa9'),side);
     c.save();c.translate(0,12);c.setLineDash([6,4]);shape(null,side,wood?'#dbb784':suit,2);c.restore();
     c.translate(f*.69,754);c.rotate(-.16);c.scale(unit,unit);
     if(gt){
       box(-88,-56,218,87,20,'#040508','#636870',4);
       for(let i=0;i<6;i++)box(-76,-48+i*12,194,6,3,vert(-48+i*12,-42+i*12,'#74777a','#0e1012'))
     }else{
       box(-71,-44,172,78,11,'#090c0ee8','#959da644',2);
       for(const x of [-44,15,74]){
         disk(x,-6,19,vert(-26,12,'#a8b2bc','#080a0c','#49535c'));disk(x,-6,14,'#030509');
         box(x-6,-30,12,30,5,horiz(x-6,x+6,'#16191b','#f2f2ed','#41474e','#080c10'));
         disk(x,-27,6,x===-44?suit:'#aba9a4','#23272c',1)
       }
     }
   });
   c.save();c.translate(0,683);c.scale(unit,unit);
   const panel='M-333 336 L-289 47 Q-278 -29 -167 -37 Q0 -94 167 -37 Q278 -29 289 47 L333 336Z';
   shape(materialTile(c,wood?'alloy':'weave'),panel,'#0c0e11',11);
   shape(vert(-90,278,wood?'#c5b79982':'#46546261','#10111457','#030406dc'),panel,'#848d9580',2);
   for(const z of [-1,1]){bolt(z*254,27,6);bolt(z*270,182,6)}
   c.restore();
   if(W>1370)label((cars[id][9]||name).toUpperCase(),0-frame*.716,686,18,'#cad0dabe',frame*.264);
   c.restore();return
 }
 // Hands follow the rim. Sleeves reach from shoulder anchors to the rotating wrists.
 const anchor=W<1000?(vintage?780:745):gt?855:vintage?887:832,dir=bank;
 c.translate(0,anchor);c.scale(unit,unit);
 function meter(x,y,R,value,end,ticks,txt,number){
   c.save();c.translate(x,y);
   disk(0,0,R+6,'#0b0e13','#030407',6);
   disk(0,0,R+1,vert(-R,R,'#fbfff5','#333d49','#f7f3e7','#34363c','#070812','#9aa6af'));
   disk(0,0,R-2,'#12161a',vert(-R,R,'#474950','#f3eee1'),1.4);
   disk(0,0,R-5,vert(-R,R,'#232a31','#060a0f','#14171e'),'#05070a',3);
   const zero=2.31,total=4.8;
   for(let k=0;k<=ticks*4;k++){
     const a=zero+total*k/(ticks*4);
     c.save();c.rotate(a);box(R*(k%4?.811:.733),-1.25,R*(k%4?.065:.151),k%4?1.7:2.9,1,k>ticks*3.4?'#ff5448':'#e9ecdb');c.restore();
     if(k%4===0&&R>59)label(Math.round(end*k/(ticks*4)),Math.cos(a)*R*.57,Math.sin(a)*R*.57,12,'#e6e9df',24)
   }
   c.save();c.rotate(zero+total*clamp(value/end,0,1));shape('#ff4b32','M-12 -3 L'+R*.83+' 0 L-12 3Z');c.restore();
   disk(0,0,5,'#cdd2dc','#202730',2);
   if(number!==undefined){box(-30,9,60,28,4,'#070d12');label(number,0,23,26,'#fffae4',56)}
   label(txt,0,R*.65,R*.14,'#efe0b7',R*.78);
   const glass=c.createLinearGradient(-R,-R,R*.25,R*.65);
   for(const [a,col] of [[0,'#e1f3ff7e'],[.45,'#cedee929'],[.46,'#8ea8b713'],[1,'#00000027']])glass.addColorStop(a,col);
   disk(0,0,R-5,glass);c.restore()
 }
 if(vintage){
   meter(0,-135,94,speed,wood?240:280,wood?8:7,'КМ/Ч',speed);
   meter(-147,-130,46,rpm*10,10,5,'RPM');meter(147,-130,46,r.gear,8,4,'GEAR',r.gear)
 }
 const gloveY=vintage?-13:0;
 for(const d of [-1,1]){
   c.save();c.scale(d,1);
   const x=span*Math.cos(bank)-gloveY*d*Math.sin(bank),y=d*span*Math.sin(bank)+gloveY*Math.cos(bank);
   const lower=360/Math.max(.4,unit);
   shape(horiz(x-71,x+107,'#080d13',suit,'#1c2431','#090b12'),'M'+(x-51)+' '+(y+48)+' Q'+x+' '+(y+160)+' 313 '+lower+' L545 '+lower+' Q'+(x+107)+' '+(y+105)+' '+(x+44)+' '+(y+14)+'Z','#070a0d',5);
   c.setLineDash([4,3]);shape(null,'M'+(x+37)+' '+(y+63)+' Q'+(x+76)+' '+(y+161)+' 445 '+lower,'#f3f3f566',1.7);c.setLineDash([]);
   c.restore()
 }
 c.rotate(dir);
 if(!rig.wheel){
   const dst=c,k=clamp(rig.h/1000*unit,1,2.4);
   c=canvas(Math.round(k*710),Math.round(k*566));c.scale(k,k);c.translate(355,283);
   const leather=horiz(-245,245,'#131726','#333945','#10141b','#434956','#1a1d26');
 if(vintage){
   const R=span;
   rig.rim??=rimSkin(r,R,wood);
   c.drawImage(rig.rim,-R-24,-R-24,2*R+48,2*R+48);
   for(let j=0;j<30;j++){const a=j*tau/30;disk(Math.cos(a)*R,Math.sin(a)*R,1.9,wood?'#b8996a':'#55595c','#121419',.75)}
   for(let a of [0,Math.PI,Math.PI/2]){
     c.save();c.rotate(a);
     shape(vert(-24,27,'#494c54','#c5c6c8','#6b727b'),'M21 -34 L'+(R-10)+' -15 V15 L21 34Z','#17191e',3);
     for(let j=0;j<4;j++)disk(70+j*37,0,12-j*1.1,'#0b0f13','#a4a8ae',1.8);
     c.restore()
   }
   disk(0,0,65,vert(-68,65,'#bec9d1','#141a1d','#b7ac98','#242527'));
   disk(0,0,60,materialTile(c,'hide'),'#08090c',2);
   disk(0,0,41,vert(-45,40,'#f4e3bf',wood?paint:'#121519','#0e1114'),led,2);
   for(let j=0;j<6;j++)bolt(Math.cos(j*tau/6)*51,Math.sin(j*tau/6)*51,4);
   label(num,0,1,34,led)
 }else{
   const edge=style==='square'?14:style==='wing'?54:104;
   box(-span-21,-142,2*span+42,287,edge,'#0a0c11','#03050a',14);
   box(-span-13,-136,2*span+26,276,edge,materialTile(c,'weave'),vert(-139,140,'#d7e3ed','#424750','#0d0e0e','#596065'),4);
   box(-span-13,-136,2*span+26,276,edge,vert(-141,132,'#f8faff3b','#00030c30','#04050897'));
   for(let d of [-1,1]){bolt(d*198,-107);bolt(d*198,96)}
   if(gt){
     shape(null,'M-232 -36 Q -184 -211 -116 -211 H116 Q184 -211 232 -36',leather,39);
     box(-9,-229,18,38,2,led)
   }
   eachSide(()=>{
     box(span-24,-120,54,232,25,'#10131a','#555d6a',4);
     for(let j=0;j<12;j++)box(span-17,-89+j*16,31,2,1,'#373f4a');
     shape(null,'M 133 -113 L 167 -128 L '+(span-6)+' -101',led,6);
     shape(null,'M 128 107 L 167 119 L '+(span-16)+' 102','#06070a',6)
   });
   // Display bezel with functional shift lights, rotary switches and toggles.
   box(-135,-100,270,173,16,'#090a0d','#5f6b77',3);
   label(name.toUpperCase(),0,101,17,led,150);
   for(let d of [-1,1]){
     bolt(144*d,-108,4);bolt(144*d,100,4);
     for(let j=0;j<3;j++){
       const x=(169+(j%2)*10)*d,y=-78+43*j;
       disk(x,y,18,'#0d1016','#919bad',2);
       const hue=[led,'#ffd437','#37d6ff','#f33154','#7cdf92'][(id+j+(d===1?2:0))%5];
       disk(x,y,14,vert(y-15,y+12,'#fff',hue,hue,'#272b31'));
       label((d<0?['N','–','R']:['P','+','D'])[j],x,y,14,'#13131a')
     }
     const x=d*175;
     disk(x,65,31,'#151921','#0a0b0c',4);
     for(let j=0;j<12;j++)disk(x+Math.cos(j*tau/12)*26,65+Math.sin(j*tau/12)*26,2,led);
     disk(x,65,22,vert(42,87,'#c0c6c8','#40474d','#111a21'));
     for(let j=0;j<24;j++)disk(x+Math.cos(j*tau/24)*20,65+Math.sin(j*tau/24)*20,1.65,'#151921');
     disk(x,65,17,vert(47,78,'#505967','#10121a'));
     box(x-3,46,6,19,3,'#ebf3ff')
   }
 }
 // Scaled gauntlets stitched around the hand, with four anatomical joints.
 eachSide(d=>{
   c.translate(span,gloveY);c.rotate(.068);
   const cloth=materialTile(c,wood?'hide':'cloth');
   const outline='M-44 66 Q-65 8 -45 -45 Q-22 -88 32 -74 Q84 -63 78 -9 Q75 30 55 89 L18 115 L-37 98Z';
   const shade=c.createRadialGradient(13,-36,2,2,-20,119);
   for(const [a,t] of [[0,wood?'#c58a53c0':'#8592a178'],[.56,wood?'#422416ab':'#0d1016b6'],[1,'#040507']])shade.addColorStop(a,t);
   shape('#020408',outline,'#0000008c',9);shape(cloth,outline);shape(shade,outline);
   const seam=wood?'#dfbc83af':'#e4edf298';
   for(let i=0;i<4;i++){
     c.save();c.translate(-13+i*18,-39-Math.sin(i*.994)*11+i*2);c.rotate(.05*i-.18);
     const len=[41,51,48,36][i];
     box(-12,-len,25,len+33,12,cloth,'#05050499',2.1);
     box(-12,-len,25,len+33,12,horiz(-12,13,'#0a0a0cd4',wood?'#ae774687':'#a7acb625','#0a0c0eb4'));
     box(-11,-len,23,len+31,11,vert(-len,25,'#f3e8da66','#00000025','#0a0c10bb'));
     shape(null,'M-9 -21 Q0 -24 9 -20','#080a0b7a',1.8);
     shape(null,'M-8 -18 Q0 -20 9 -17','#eedfcc40',1.1);c.restore()
   }
   const thumb='M-16 29 Q-38 17 -54 -14 Q-66 -30 -56 -41 Q-43 -54 -26 -35 L-1 -8';
   shape(cloth,thumb);shape(horiz(-63,-13,'#030609eb',wood?'#955c31b4':'#79839361','#07090bc0'),thumb);
   c.save();c.setLineDash([1.7,2.4]);
   shape(null,'M-48 -29 Q-24 -19 -20 17 Q-13 57 23 75 M62 -15 Q61 18 42 57',seam,1.3);
   c.restore();
   if(!wood){
     const pad='M-13 12 Q31 17 61 5 L53 34 L38 59 L5 55Z';
     shape(materialTile(c,'weave'),pad,'#0b0d12',4);shape(vert(7,66,'#cad4e433','#0a0b0bb5'),pad);
     shape(null,'M-9 13 Q29 18 58 7',suit,4);
     c.save();c.scale(d,1);label(cars[id][9]||'VOLT',23*d,32,12,'#fff',52);c.restore()
   }else for(let i=0;i<3;i++)for(let j=0;j<4;j++)disk(-4+j*15,14+i*11,2.1,'#17100b','#a6754e',.7);
   c.rotate(-.116);
   box(-42,65,112,62,12,cloth,'#05070a',3);box(-42,65,112,62,12,horiz(-44,70,'#06070de3',wood?'#9b6039af':'#3e485654','#030508e0'));
   box(-38,72,97,28,5,wood?'#291912':'#0c1018','#70727699',1);
   c.setLineDash([2.5,2.5]);box(-33,75,87,22,3,null,seam,.9);c.setLineDash([]);
   c.scale(d,1);label(wood?'ROSSO   19':name.toUpperCase(),10*d,86,11,'#f7f5ea',75)
 });
   rig.wheel=c.canvas;rig.rim=null;c=dst
 }
 c.drawImage(rig.wheel,-355,-283,710,566);
 if(!vintage){
   box(-123,-89,246,152,9,vert(-89,64,'#152237','#040a13'));
   for(let j=0;j<17;j++){
     const lit=(j+1)/17<=rpm,col=j<7?'#16f3aa':j<12?'#ff4343':'#48a1ff';
     if(lit)glow(c,(j-8)*14,-118,15,col+'66');
     disk((j-8)*14,-118,5.1,lit?col:'#080b12','#3d454e',1)
   }
   if(layout===2||gt){
     arc(0,0,79,3.54,5.89,'#303a43',7);arc(0,0,79,3.54,3.54+2.35*rpm,led,7);
     label(speed,0,-12,62,'#fff',128);label('КМ/Ч',0,31,15,led);
     label(r.gear,91,-8,40,'#ffdc69');label('L'+r.lap,-91,-7,26,led);
   }else{
     const d=layout===0?1:-1;
     box(83*d-32,-67,64,100,8,led);
     label(r.gear,83*d,-17,60,'#0c1118',55);label(speed,-37*d,-23,64,'#f1f9ff',140);
     label('КМ/Ч',-37*d,21,16,led);label('L'+r.lap+' / '+r.laps,83*d,48,13,'#c5d5ed')
   }
 }
 c.restore()
}
let dropAtlas;
function dropletShapes(){
 if(dropAtlas)return dropAtlas;
 dropAtlas=Array.from({length:12},(_,i)=>{
   const c=canvas(72,88),rng=randomSource(i+715);c.translate(36,43);
   const p=new Path2D(),taper=i%4*.11;
   for(let j=0;j<=32;j++){
     const a=tau*j/32,k=27+Math.cos(a*3+i)*1.61+Math.sin(a*5+i)*1.09+rng();
     const x=Math.cos(a)*k*(1+taper*Math.sin(a))*.94,y=Math.sin(a)*k*(1+taper);
     if(!j)p.moveTo(x,y);else p.lineTo(x,y)
   }
   p.closePath();
   const g=c.createRadialGradient(7,8,2,1,1,31);
   for(const [a,t] of [[0,'#def9ff09'],[.58,'#b7d5e51d'],[.88,'#0a1d3579'],[1,'#bcddf9aa']])g.addColorStop(a,t);
   c.fillStyle=g;c.fill(p);c.strokeStyle='#0714275c';c.lineWidth=2;c.stroke(p);
   c.clip(p);c.fillStyle=grad(c,0,-28,0,29,'#1422346e','#e9fcff0e','#f7ffff9e');c.fillRect(-34,-36,68,72);
   c.lineWidth=3.1;c.lineCap='round';c.strokeStyle='#f8ffffdc';c.beginPath();c.arc(-2,-3,17+i%3,3.8,4.52+rng()*.51);c.stroke();
   glow(c,9,19,10,'#edfffffd');return c.canvas
 });
 return dropAtlas
}
function drawGlass(c,rig,r,W,t){
 const wet=r.tr.precip>0,dt=clamp(t-rig.t,0,.4);rig.t=t;
 const from=rig.phase,cycles=from+dt*.88;
 rig.phase=r.wiper?cycles:Math.min(cycles,Math.ceil(from));
 const angle=phase=>-1.49*Math.cos(tau*phase);
 const start=angle(from),end=angle(rig.phase),middle=Math.ceil(from*2)/2,peak=middle<=rig.phase?angle(middle):end;
 const lo=Math.min(start,end,peak),hi=Math.max(start,end,peak),sweeping=r.wiper||from!==rig.phase;
 const half=W*.5,R=645,rnd=rig.rand;
 const spawn=(x,y,k,vx,vy,life,mud=false)=>{
   if(rig.drops.length>=530)return;
   rig.drops.push({x,y,k,vx,vy,life,mud,age:0,sway:rnd()*tau,mobility:.34+rnd()*.99,pic:Math.floor(rnd()*12)})
 };
 const splash=r.splash,age=t-(splash?.at??-10);
 if(age>=0&&age<.52&&rig.splashAt!==splash.at){
   rig.splashAt=splash.at;
   for(let i=0;i<(splash.mud?34:67)+(splash.mud?57:132)*splash.power;i++){
     const d=rnd()<.5+splash.bias*.37?1:-1;
     const x=half+d*(.05+rnd()*.41)*W;
     spawn(x,587-rnd()*107,1.9+rnd()**2*(splash.mud?9:15)*splash.power,-d*rnd()*445,-(310+rnd()*1230)*splash.power,(splash.mud?3.4:.48)+rnd()*3.2,!!splash.mud)
   }
 }
 if(wet){
   if(!rig.seeded){rig.water=118;rig.seeded=true}
   rig.water+=dt*r.tr.precip*(72+r.v*1.41);
   while(rig.water>=1){
     rig.water--;spawn(rnd()*W,rnd()*601,1.08+rnd()**2.8*8.6,rnd()*8-4,rnd()*13,1.58+rnd()*5)
   }
 }
 if(rig.drops.length){
   const paths=dropletShapes(),bins=rig.bins??=new Map();bins.clear();
   const draft=r.v*r.v*.034,wind=-9-24*r.steer+7*Math.sin(t*.89);
   c.save();c.beginPath();c.rect(0,0,W,616);c.clip();c.lineCap='round';
   if(age>=0&&age<.55&&!r.wiper){
     const f=age/.55;
     for(const d of [-1,1]){
       const height=Math.min(391,(1-f)**.7*(1-Math.exp(-22*f))*splash.power*306*(1+d*splash.bias*.62));
       c.fillStyle=splash.mud?grad(c,0,600-height,0,607,'#91593300','#6b432c91','#442518af'):grad(c,0,600-height,0,607,'#e3ffff00','#e2f5ff51','#82b0d25d','#608fa719');c.globalAlpha=.78*(1-f);
       c.beginPath();c.moveTo(half,616);
       let px=half,py=616;
       for(let j=0;j<=64;j++){
         const u=j/64,X=half+d*half*u,Y=616-height*(.69+.055*Math.cos(j*2.7+f*3)+.13*Math.sin(.49*j+f*6)+.14*Math.sin(.22*j+f*3))*Math.sin(u*2.55);
         c.quadraticCurveTo(px,py,(px+X)*.5,(py+Y)*.5);px=X;py=Y
       }
       c.lineTo(half+d*half,616);c.fill()
     }
   }
   for(let j=rig.drops.length-1;j>=0;j--){
     const q=rig.drops[j],k=q.k;q.age+=dt;
     const mobility=(q.mud?.035:1)*q.mobility*clamp((k-1.8)*.22,0,1);
     const decay=1-Math.exp(-dt*(q.vy<-150?3.9:6.2));
     const flow=(q.x-half)/half;
     q.vx+=decay*((wind+flow*draft*.84+Math.cos(q.sway+t*4)*19)*mobility-q.vx);
     q.vy+=decay*((k*k*.98-draft*(.58+.58*q.mobility)+7*Math.sin(t*5+q.sway))*mobility-q.vy);
     q.x+=dt*q.vx;q.y+=dt*q.vy;
     const x=q.x-half,y=663-q.y,dir=Math.atan2(x,y);
     const sweep=sweeping&&dir>=lo-.038&&dir<=hi+.038&&x*x+y*y<(R+7)**2;
     if(sweep||q.age>q.life||q.y>624||q.y<-15||q.x<0||q.x>W){rig.drops.splice(j,1);continue}
     const cell=(q.x>>4)+256*(q.y>>4),near=bins.get(cell);
     if(near&&q.mud===near.mud&&(q.x-near.x)**2+(q.y-near.y)**2<(.64*(k+near.k))**2){
       near.k=Math.min(19,Math.sqrt(k*k+near.k*near.k));near.vy=(near.vy+q.vy)*.5;
       rig.drops.splice(j,1);continue
     }
     bins.set(cell,q);
     c.globalAlpha=Math.min(.94,Math.max(0,(q.life-q.age)*3),q.age*24+.39);
     const speed=Math.hypot(q.vx,q.vy),stretch=1+Math.min(1.38,speed*.004);
     if(speed>32&&k>3.9){
       c.strokeStyle=q.mud?'#6a422aa3':'#c2e6fb46';c.lineWidth=k*.47;c.beginPath();c.moveTo(q.x,q.y);
       c.quadraticCurveTo(q.x-q.vx*.085+Math.sin(q.sway)*k,q.y-q.vy*.085,q.x-q.vx*.18,q.y-q.vy*.18);c.stroke()
     }
     if(speed>12){c.save();c.translate(q.x,q.y);c.rotate(-Math.atan2(q.vx,q.vy))}
     const X=speed>12?0:q.x,Y=speed>12?0:q.y;
     if(q.mud){
       c.fillStyle=q.pic%2?'#724628':'#512f1b';c.beginPath();
       c.ellipse(X,Y,k,k*stretch*1.17,q.sway,0,tau);
       c.ellipse(X+k*.92,Y-k*.37,k*.42,k*.64,0,0,tau);c.fill();
       c.fillStyle='#ca965c91';c.beginPath();c.arc(X-.28*k,Y-.55*k,k*.21,0,tau);c.fill()
     }else c.drawImage(paths[q.pic],X-k*1.31,Y-k*1.56*stretch,k*2.62,k*3.12*stretch);
     if(speed>12)c.restore()
   }
   c.restore()
 }
 if(sweeping&& (r.wiper||rig.phase%1!==0)){
   c.save();c.translate(half,663);c.rotate(end);c.lineCap='round';
   const stroke=(x,y,u,v,col,width)=>{
     c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
   };
   stroke(0,0,-12,-R*.5,'#03060a',15);stroke(-3,0,-15,-R*.5,'#657081',3);
   stroke(-12,-R*.5,0,-R*.61,'#141920',11);
   stroke(0,-62,0,-R,'#080c11',12);stroke(-4,-63,-4,-R,'#97a3ad',2.2);
   c.fillStyle='#272e36';c.fillRect(-10,-R*.64,20,47);c.restore()
 }
}
function drawInterior(view,r,el,t){
 const scale=renderScale(false,1),native=typeof el.before==='function';
 const w=native?Math.round(innerWidth*scale):view.el.width,h=native?Math.round(innerHeight*scale):view.el.height,W=w/h*1000,k=h/1000;
 let rig=view.seatRig;
 if(!rig||rig.r!==r||rig.w!==w||rig.h!==h){
   el.width=w;el.height=h;
   rig?.base?.remove?.();rig?.visor?.remove?.();
   const c=canvas(w,h);
   c.scale(k,k);paintCabin(c,W,r,!view.renderer,true);c.setTransform(1,0,0,1,0,0);
 const old=r.id===8||r.id===9,gt=r.id===17||r.id>=20;
 for(const m of cabinMirrors(w,h,r.id)){
   const {x,y,width:a,height:b,side:d}=m;
   const trim=cockpits[r.id][2],rim=b*.11,rad=b*(old?.47:gt?.135:.26);
   const path=(n,fill)=>{c.beginPath();c.roundRect(x-n,y-n,a+2*n,b+2*n,rad+n);if(fill){c.fillStyle=fill;c.fill()}};
   c.lineCap='round';c.lineWidth=rim*1.29;c.strokeStyle='#10141d';
   c.beginPath();c.moveTo(x+a*(d===1?.26:.74),y+b);c.lineTo(x+a*(d===1?.26:.74)-d*a*.13,h*.639);c.stroke();
   path(rim*1.52,'#080b11');path(rim*1.33,grad(c,0,y-rim,0,y+b+rim,old?'#e1e7eb':trim,'#252b33',(r.cfg||cars[r.id])[1],'#11151e'));
   path(rim*.53,'#0c1017');path(0);c.save();c.clip();c.clearRect(x,y,a,b);
   c.fillStyle=grad(c,0,y,0,y+b,'#c6f4ff4a','#5a9ec118','#12233556');c.fillRect(x,y,a,b);c.restore()
 }
   if(native){c.canvas.className='cockpitShell';el.before(c.canvas)}
   rig=view.seatRig={r,w,h,t,base:c.canvas,phase:0,water:0,drops:[],rand:randomSource(41+r.id)}
 }
 if(native&&(r.tr.precip>0||r.wiper||rig.phase%1||rig.drops.length||r.splash)){
   if(!rig.visor){
     rig.visor=document.createElement('canvas');rig.visor.className='cockpitShell';el.before(rig.visor)
   }
   const z=Math.min(k,view.renderer&&view.quality>.7?2.16:1.16);
   const gw=Math.round(W*z),gh=Math.round(1000*z);
   if(rig.visor.width!==gw||rig.visor.height!==gh){rig.visor.width=gw;rig.visor.height=gh}
   const glass=rig.visor.getContext('2d');glass.setTransform(z,0,0,z,0,0);glass.clearRect(0,0,W+1,720);
   drawGlass(glass,rig,r,W,t)
 }
 // The mirror apertures stay transparent as the world moves underneath.
 // Reuse a dry cockpit until a driver input or instrument actually changes.
 if(native||r.tr.precip<=0&&!r.wiper&&rig.phase%1===0&&!rig.drops.length&&t-(r.splash?.at??-9)>1){
   const key=[r.steer.toFixed(4),Math.round(r.v*3.6),r.rpm.toFixed(3),r.gear,r.lap].join('/');
   if(key===rig.last){rig.t=t;return}
   rig.last=key
 }else rig.last=null;
 const c=el.getContext('2d');
 c.setTransform(1,0,0,1,0,0);if(native)c.clearRect(w*.5-575*k,h*.45,1150*k,h*.55+1);else{c.clearRect(0,0,w,h);c.drawImage(rig.base,0,0)}
 c.setTransform(k,0,0,k,0,0);
 if(!native)drawGlass(c,rig,r,W,t);
 paintCabin(c,W,r,!view.renderer,false,rig)
}
