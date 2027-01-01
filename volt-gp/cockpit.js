'use strict';
// Driver eye height, steering wheel style, accent, screen style, grip span,
// wheel travel and seat trim are individual to each chassis.
const cockpits=[
 [1.01,'wing','#ff3043',0,242,.62,'#98122a'],
 [1.03,'arc','#30e1ff',1,235,.69,'#1056cf'],
 [1.02,'square','#ffb225',2,247,.63,'#d58b23'],
 [.986,'wing','#4bf9b8',1,228,.72,'#157862'],
 [.956,'arc','#ff6bd4',2,226,.73,'#6126b1'],
 [.947,'square','#ff3455',0,224,.78,'#9babbf'],
 null,null,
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
];
function cabinMirrors(w,h,id){
 const old=id===8||id===9,gt=id===17,slim=w<h;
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
       lens.position.set(origin.x+.66*d*Math.cos(head),cockpits[r.id][0]-.046,origin.z+.66*d*Math.sin(head));
       lens.aspect=m.width/m.height;
       lens.rotation.set(-.064,Math.PI-head+d*.225,0,'YXZ');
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
     const img=view.fronts[b.id]??=carSprite(b.id,Math.PI,true,212);
     c.drawImage(img,p[0]-B/2,p[1]-B*.6,B,B*.65);
     if(b.lights)for(let q of [-1,1])glow(c,p[0]+q*B*.33,p[1]-B*.18,.12*B,'#dafbffd0')
   }
   c.globalAlpha=clamp(tr.fog*14,0,.57);c.fillStyle=tr.haze;c.fillRect(0,0,W,H);c.restore()
 }
}
// The cockpit uses a 1000-unit vertical coordinate system. Dashboard, wheel,
// visor and mirror bezels share the physical size of the active drawing buffer.
function paintCabin(c,W,r,lite,baseOnly){
 const [name,paint,trim,num]=cars[r.id],id=r.id;
 const [,style,led,layout,span,travel,suit]=cockpits[id];
 const gt=style==='gt',vintage=layout===3,wood=style==='wood',speed=Math.round(r.v*3.6),rpm=r.rpm;
 const frame=W*.5,unit=Math.min(1,W/(W<1000?1040:1220)),bank=r.steer*travel;
 const vert=(a,b,...colors)=>grad(c,0,a,0,b,...colors),horiz=(a,b,...colors)=>grad(c,a,0,b,0,...colors);
 const chrome=vert(650,890,'#b1bccb','#242a34','#d4e0ea','#60697a','#232732');
 const dark=vert(610,992,'#474e5c','#20232c','#070a11','#161923','#06070a');
 const leather=horiz(-245,245,'#131726','#333945','#10141b','#434956','#1a1d26');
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
   // Monocoque, painted coaming, carbon weave, seam and side consoles.
   const lip=gt?641:wood?617:id===9?642:606;
   const rim='M'+(-frame-20)+' 665 Q'+(-frame*.52)+' 599 '+(-204*unit)+' '+lip+' Q0 '+(lip-27)+' '+(204*unit)+' '+lip+' Q'+frame*.52+' 599 '+(frame+20)+' 665';
   shape(dark,rim+' V1030 H'+(-frame-20)+'Z');
   shape(null,rim,'#08090d',31);shape(null,rim,gt?'#424b56':paint,22);shape(null,rim,wood?'#ffaa9e':'#f6fcff66',3);
   c.save();c.beginPath();c.rect(-frame,668,W,340);c.clip();
   for(let x=-frame-320;x<frame;x+=8){
     shape(null,'M'+x+' 668 l320 336','#7388ac16',3);
     shape(null,'M'+(x+320)+' 668 l-320 336','#05081253',2)
   }
   c.restore();
   eachSide(()=>{
     const x=frame*.56;
     if(!gt){
       shape(horiz(x,frame,paint,'#121721',paint),'M'+(x*.77)+' 1030 L'+x+' 838 L'+frame+' 648 V1030Z');
       shape(null,'M'+(x*.77)+' 1030 L'+x+' 838 L'+frame+' 648',led,7)
     }else{
       for(let i=0;i<8;i++)box(x,686+i*9,frame*.39,6,3,'#050709','#424856',1);
       shape(null,'M'+frame+' 794 L'+x+' 794 L'+(x*.79)+' 731',led,3)
     }
     c.translate(335*unit,710);c.scale(unit,unit);
     for(const v of [-1,1])bolt(19+v*13,1,4);
     for(let i=0;i<3;i++){
       disk(23+i*32,42,12,'#0d1017','#5c6573',2);disk(23+i*32,42,7,i===id%3?led:'#333d4b')
     }
   });
   if(gt&&W>1400)label('BOLIDE   X',frame*.689,857,24,led,frame*.41);
   if(vintage&&W>1300)label(wood?'ROSSO   /   19':'LOTUS   /   5',frame*.686,712,21,led,frame*.34);
   c.restore();return
 }
 // Hands follow the rim. Sleeves reach from shoulder anchors to the rotating wrists.
 const anchor=W<1000?(vintage?780:745):gt?855:vintage?880:832,dir=bank;
 c.translate(0,anchor);c.scale(unit,unit);
 function meter(x,y,R,value,end,ticks,txt,number){
   c.save();c.translate(x,y);
   disk(0,0,R+6,'#0b0e13','#030407',6);
   disk(0,0,R+1,vert(-R,R,'#f1f0eb','#69707a','#f7f3e7','#454e5a'));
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
   label(txt,0,R*.65,R*.14,'#efe0b7',R*.78);c.restore()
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
   shape(null,'M'+(x+37)+' '+(y+63)+' Q'+(x+76)+' '+(y+161)+' 445 '+lower,led,7);
   c.restore()
 }
 c.rotate(dir);
 if(vintage){
   const R=span;
   arc(0,0,R,0,tau,'#090b0e',42);arc(0,0,R,0,tau,wood?vert(-R,R,'#743519','#cb8348','#542310'):leather,32);
   arc(0,0,R-8,0,tau,wood?'#ffd7908c':'#838795',2);
   for(let a of [0,Math.PI,Math.PI/2]){
     c.save();c.rotate(a);
     shape(vert(-24,27,'#494c54','#c5c6c8','#6b727b'),'M21 -34 L'+(R-10)+' -15 V15 L21 34Z','#17191e',3);
     for(let j=0;j<4;j++)disk(70+j*37,0,12-j*1.1,'#0b0f13','#a4a8ae',1.8);
     c.restore()
   }
   disk(0,0,62,'#191c22',wood?'#d5dce1':led,5);
   disk(0,0,40,wood?paint:'#121519',led,2);
   for(let j=0;j<6;j++)bolt(Math.cos(j*tau/6)*51,Math.sin(j*tau/6)*51,4);
   label(num,0,1,34,led)
 }else{
   const edge=style==='square'?14:style==='wing'?54:104;
   box(-span-21,-142,2*span+42,287,edge,'#0a0c11','#03050a',14);
   box(-span-13,-136,2*span+26,276,edge,leather,'#798391',3);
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
   label(name.toUpperCase(),0,101,17,led,150);
   for(let d of [-1,1]){
     bolt(144*d,-108,4);bolt(144*d,100,4);
     for(let j=0;j<3;j++){
       const x=(169+(j%2)*10)*d,y=-78+43*j;
       disk(x,y,18,'#0d1016','#919bad',2);
       disk(x,y,13,[led,'#ffd437','#37d6ff','#f33154','#7cdf92'][(id+j+(d===1?2:0))%5]);
       label((d<0?['N','–','R']:['P','+','D'])[j],x,y,14,'#13131a')
     }
     const x=d*175;
     disk(x,65,31,'#151921','#0a0b0c',4);
     for(let j=0;j<12;j++)disk(x+Math.cos(j*tau/12)*26,65+Math.sin(j*tau/12)*26,2,led);
     disk(x,65,20,vert(42,87,'#59626e','#111a21'));
     box(x-3,46,6,19,3,'#ebf3ff')
   }
 }
 // Separate palms, four curled fingers, reinforced knuckles, thumb and cuff.
 eachSide(d=>{
   c.translate(span,gloveY);
   const seam=wood?'#fff0ce':led;
   const back=wood?horiz(-58,66,'#271b14','#9f6b40','#503020','#160f10'):horiz(-58,75,'#090b10','#424857','#141a25','#060911');
   shape(back,'M -35 75 Q-58 41 -51 1 L-43 -52 Q-38 -79 -12 -80 Q 42 -87 62 -51 Q87 -12 66 40 L44 86 Z','#070b12',5);
   for(let j=0;j<4;j++){
     const y=-78+j*23;
     box(-21+j*3,y,69-j*2,25,11,vert(y,y+23,j===0?seam:'#797e89',wood?'#83502d':'#292e39','#0a0f15'),'#10141c',2)
   }
   shape(back,'M-25 23 Q -68 7 -70 -23 Q -67 -48 -43 -37 L-4 -5 Z','#0d0e13',4);
   shape(suit,'M -15 5 L31 -12 L61 10 L42 66 L-11 60Z','#0a0f18',3);
   shape(null,'M-7 12 L30 -3 L51 12 L37 54 L-6 50Z',seam,2);
   for(let j=0;j<3;j++)shape(null,'M'+(3+j*11)+' 34 l9 -15',seam,5);
   box(-39,62,99,51,13,back,'#0c0f13',4);box(-32,73,86,6,3,seam);
   c.scale(d,1);label(String(num).padStart(2,'0'),10*d,96,19,'#fff',44)
 });
 c.restore()
}
function drawGlass(c,rig,r,W,t){
 const wet=r.tr.precip>0;
 const dt=clamp(t-rig.t,0,.4);
 rig.t=t;
 const from=rig.phase,cycles=from+dt*.88;
 rig.phase=r.wiper?cycles:Math.min(cycles,Math.ceil(from));
 const angle=phase=>-1.49*Math.cos(tau*phase);
 const start=angle(from),end=angle(rig.phase);
 const middle=Math.ceil(from*2)/2;
 const peak=middle<=rig.phase?angle(middle):end;
 const lo=Math.min(start,end,peak),hi=Math.max(start,end,peak),sweeping=r.wiper||from!==rig.phase;
 const half=W*.5,R=645;
 if(wet){
   const rnd=rig.rand;
   if(!rig.seeded){rig.water=118;rig.seeded=true}
   rig.water+=dt*r.tr.precip*(62+r.v*1.25);
   while(rig.water>=1){
     rig.water--;
     if(rig.drops.length<430)rig.drops.push({x:rnd()*W,y:rnd()*611,size:1.55+Math.pow(rnd(),2.3)*8,age:0,life:1.3+rnd()*4})
   }
   for(let j=rig.drops.length-1;j>=0;j--){
     const q=rig.drops[j],k=q.size;
     q.age+=dt;
     const dy=(k*k*.98-1.64*r.v)*Math.min(1,q.age*1.8);
     q.y+=dt*dy;
     q.x+=dt*((q.x-half)*.0029*r.v-13*r.steer+Math.sin(j*.73+q.age*3)*6);
     const x=q.x-half,y=663-q.y,dist=Math.hypot(x,y),dir=Math.atan2(x,y);
     if(q.age>q.life||q.y>620||q.y<0||q.x<0||q.x>W||
        (sweeping&&dist<R+8&&dist>56&&dir>=lo-.035&&dir<=hi+.035)){
       rig.drops.splice(j,1);continue
     }
     c.globalAlpha=Math.min(1,(q.life-q.age)*4,q.age*24+.26);
     const stretch=1+Math.min(.9,Math.abs(dy)*.003);
     if(Math.abs(dy)>44&&k>5){
       c.strokeStyle='#e3f7ff48';c.lineWidth=k*.32;
       c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+1,q.y-dy*.27);c.stroke()
     }
     c.drawImage(rig.bead,q.x-1.27*k,q.y-1.27*k*stretch,2.54*k,2.54*k*stretch)
   }
   c.globalAlpha=1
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
 const w=view.el.width,h=view.el.height,W=w/h*1000,k=h/1000;
 let rig=view.seatRig;
 if(!rig||rig.r!==r||rig.w!==w||rig.h!==h){
   el.width=w;el.height=h;
   const panel=canvas(w,h),bead=canvas(64,64);
   panel.scale(k,k);paintCabin(panel,W,r,!view.renderer,true);
   const v=bead.createRadialGradient(38,42,2,32,32,27);
   for(const [x,col] of [[0,'#e1faff20'],[.59,'#c2e2f52c'],[.91,'#09172568'],[1,'#ffffff90']])v.addColorStop(x,col);
   bead.fillStyle=v;bead.beginPath();bead.arc(32,32,27,0,tau);bead.fill();
   bead.strokeStyle='#efffffdf';bead.lineWidth=4;bead.beginPath();bead.arc(30,30,19,3.8,4.87);bead.stroke();
   glow(bead,41,49,10,'#f8ffffc9');
   rig=view.seatRig={r,w,h,t,base:panel.canvas,bead:bead.canvas,phase:0,water:0,drops:[],rand:randomSource(41+r.id)}
 }
 // The mirror apertures stay transparent as the world moves underneath.
 // Reuse a dry cockpit until a driver input or instrument actually changes.
 if(r.tr.precip<=0&&!r.wiper&&rig.phase%1===0){
   const key=[r.steer.toFixed(4),Math.round(r.v*3.6),r.rpm.toFixed(3),r.gear,r.lap].join('/');
   if(key===rig.last){rig.t=t;return}
   rig.last=key
 }else rig.last=null;
 const c=el.getContext('2d');
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.drawImage(rig.base,0,0);
 const old=r.id===8||r.id===9,gt=r.id===17;
 for(const m of cabinMirrors(w,h,r.id)){
   const {x,y,width:a,height:b,side:d}=m;
   const trim=cockpits[r.id][2],rim=b*.11,rad=b*(old?.47:gt?.135:.26);
   const path=(n,fill)=>{c.beginPath();c.roundRect(x-n,y-n,a+2*n,b+2*n,rad+n);if(fill){c.fillStyle=fill;c.fill()}};
   c.lineCap='round';c.lineWidth=rim*1.29;c.strokeStyle='#10141d';
   c.beginPath();c.moveTo(x+a*(d===1?.26:.74),y+b);c.lineTo(x+a*(d===1?.26:.74)-d*a*.13,h*.639);c.stroke();
   path(rim*1.52,'#080b11');path(rim*1.33,grad(c,0,y-rim,0,y+b+rim,old?'#e1e7eb':trim,'#252b33',cars[r.id][1],'#11151e'));
   path(rim*.53,'#0c1017');path(0);c.save();c.clip();c.clearRect(x,y,a,b);
   c.fillStyle=grad(c,0,y,0,y+b,'#c6f4ff4a','#5a9ec118','#12233556');c.fillRect(x,y,a,b);c.restore()
 }
 c.setTransform(k,0,0,k,0,0);
 drawGlass(c,rig,r,W,t);
 paintCabin(c,W,r,!view.renderer,false)
}
