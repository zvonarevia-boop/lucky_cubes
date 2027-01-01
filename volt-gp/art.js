'use strict';
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function grad(c,x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function polygon(c,points,color){c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill()}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// The skyline is generated at the final panorama resolution. Periodic
// ridge noise keeps both ends of a full turn continuous.
function mountainRange(c,tr,w,height,rand){
 const fuji=tr.biome===2,scale=height/1024,heights=new Float32Array(w);
 const hash=Float32Array.from({length:4096},()=>rand()-.5);
 function field(x,n){
   const f=x*n/w,k=Math.floor(f),p=f-k;
   return mix(hash[(k+n)&(n-1)],hash[(k+1+n)&(n-1)],p*p*(3-2*p))
 }
 const relief=(x)=>field(x,16)*125+field(x,32)*71+field(x,64)*39+field(x,128)*24+field(x,256)*13+field(x,512)*7+field(x,1024)*4+field(x,2048)*2;
 const peak=x=>Math.abs((x/w*6+.51)%1-.5)*2;
 for(let x=0;x<w;x++){
   const k=peak(x),lift=fuji?Math.max(0,1.08-k*1.94)**1.37:Math.max(0,1-k)**1.33;
   heights[x]=fuji?711-Math.min(1,lift)*243+relief(x)*.25:653-123*lift+relief(x)*.89;
 }
 const start=Math.floor((Math.min(...heights)-2)*scale),end=Math.ceil(833*scale),depth=end-start;
 const im=c.createImageData(w,depth),data=im.data;
 const light=tr.id===5?.63:tr.id===3?.86:1;
 const C=fuji?[113,114,156]:[87,120,150];
 const fog=tr.id===7?[182,200,215]:fuji?[223,199,210]:[200,218,227];
 const h=(x)=>heights[(x+w)%w];
 for(let y=0;y<depth;y++){
   const v=(y+start)/scale;
   const mist=clamp((v-531)/310,0,.98);
   for(let x=0,i=y*w*4;x<w;x++,i+=4){
     const d=v-heights[x];if(d<0)continue;
     // Eroded gullies, snowfields and exposed strata are defined in
     // panorama pixels. The two sides of each ridge receive different light.
     const q=x+Math.round(d*(.24*Math.sin(x*tau/w*11)+.16)+2.5*field(x+y*2,512));
     const slope=(h(q+23)-h(q-23))*.023+(h(q+6)-h(q-6))*.081;
     const crag=field(q,512)+field(q-y,1024)*.36+field(q+y*3,2048)*.21;
     let lit=clamp(slope*.52+.48+crag*.3,0,1);
     const grain=rand()-.5,scree=crag*21+grain*14+Math.sin(d*.45+q*.17)*1.6;
     const snowLine=(tr.id===7?674:fuji?571:605)+26*field(q,64)+crag*36+lit*15+grain*11;
     const ice=clamp((snowLine-v)/9-.56*Math.max(0,Math.abs(slope)-.8),0,1);
     const haze=clamp(mist*.71+Math.min(.38,d*.0016),0,.93);
     for(let k=0;k<3;k++){
       const rock=C[k]+(lit-.45)*69+scree;
       const snow=140+k*19+lit*(110-k*15)+scree*.51;
       data[i+k]=mix(mix(rock,snow,ice),fog[k],haze)*light
     }
     data[i+3]=255
   }
 }
 // Draw only the ridge onto the sky, preserving the sun and clouds.
 const layer=canvas(w,depth);layer.putImageData(im,0,0);
 c.drawImage(layer.canvas,0,start/scale,w,depth/scale);
 layer.canvas.width=layer.canvas.height=1;
 for(let row=0;row<3;row++){
   const col=(fuji?['#85839f','#625d81','#3e405d']:['#688595','#436678','#274756'])[row];
   c.beginPath();c.moveTo(0,840);
   for(let x=0;x<=w;x+=2){
     const y=713+row*37+relief(x+row*523)*(.7-row*.135)+Math.sin(x/w*tau*7+row)*12;
     c.lineTo(x,y);c.lineTo(x+1,y-(.6+rand()*2.2)*(row+1));c.lineTo(x+2,y)
   }
   c.lineTo(w,840);c.fillStyle=col;c.fill();
   c.fillStyle=grad(c,0,647,0,841,tr.haze+'00',tr.haze+(row===2?'22':'81'));c.fillRect(0,647,w,194)
 }
}

function panorama(index,thumb=false,maxWidth=8192){
 const tr=circuits[index],rand=randomSource(4814+index),w=thumb?768:Math.min(8192,maxWidth),h=1024;
 const height=thumb?1024:Math.round(w/6),c=canvas(w,height);
 c.scale(1,height/1024);
 const dusk=tr.biome===1,fuji=tr.biome===2;
 c.fillStyle=grad(c,0,0,0,832,...tr.sky);c.fillRect(0,0,w,h);
 // Painted horizon. Units of the panorama correspond to a radius of 978 m.
 const sun=thumb?527:w*4050/6144,sy=dusk?678:fuji?599:477;
 for(let i=0;i<(thumb?35:210);i++){
   const x=rand()*w,y=rand()*510+110,s=rand()*153+22;
   c.save();c.translate(x,y);c.scale(1,.17);
   for(let j=0;j<12;j++)glow(c,(rand()-.5)*s*2,rand()*s*.45,s*(.1+rand()*.65),dusk?'#ffcdaf39':'#fffdf633');
   c.restore()
 }
 glow(c,sun,sy,510,dusk?'#ffaf4288':'#fff5b590');glow(c,sun,sy,184,'#fff6ced6');
 c.fillStyle='#fffee9';c.beginPath();c.ellipse(sun,sy,(dusk?43:23)*(thumb?1:w/6144),dusk?43:23,0,0,tau);c.fill();
 if(tr.id===5||tr.id===3||tr.id===7||tr.id===9){
   c.fillStyle=grad(c,0,0,0,835,...tr.sky);c.fillRect(0,0,w,835);
   for(let j=0;j<(thumb?35:220);j++){
     const x=rand()*w,y=420+rand()*243,s=110+rand()*245;
     c.save();c.translate(x,y);c.scale(1,.34);
     for(let k=0;k<8;k++)glow(c,(rand()-.5)*s*2,rand()*s*.61,(rand()*.63+.25)*s,j%3?'#1a324127':'#c6def54a');
     c.restore()
   }
 }
 const colors=[['#97b6cd','#6387a0','#3e667a','#244151'],['#dc8792','#ad6574','#814c63','#42354c'],['#998eb7','#766e98','#55537c','#383a61']][tr.biome];
 const peaks=thumb?[240]:[470,1410,2470,3620,4800,5680];
 if(!thumb&&!dusk)mountainRange(c,tr,w,height,rand);
 else for(let j=0;j<4;j++){
   let f=0,prev=0;const heights=[];
   for(let x=0;x<w;x++){
     const a=x*tau/w,dist=Math.min(...peaks.map(p=>Math.abs(p-x)));
     f=f*.9+rand()*5-2.5;
     const mountain=Math.max(0,1-Math.pow(Math.max(0,dist-25)/395,.78));
     let height=55+(Math.sin(a*(thumb?2:13)+j*4)*28+Math.sin(a*(thumb?4:26)+j*6)*12+Math.sin(a*(thumb?11:49))*6+f)*(1-j*.12);
     if(!j&&fuji)height=67+280*mountain+f*.42;
     else if(!j&&!dusk)height+=100+125*mountain+Math.cos(x*.047)*9+Math.sin(x*.071)*6;
     else if(j===1&&!dusk)height+=60+Math.sin(4*a+1)*32;
     else if(dusk)height*=1.32;
     let y=822-height*(1-j*.18)+j*5;heights.push(y);
     c.fillStyle=colors[j];c.fillRect(x,y,1,1024-y);
     if(j===3&&!dusk&&rand()>.25){
       const s=6+rand()*11;polygon(c,[x-4,y+1,x,y-s,x+4,y+1],colors[3])
     }
     prev=y
   }
   if(!j&&!dusk){
     for(let i=0;i<w-1;i+=2){
       const y=heights[i],slope=heights[Math.min(i+22,w-1)]-heights[Math.max(0,i-22)];
       const h=Math.max(0,(fuji?575:629)-y+7*Math.cos(i*.3)+19*Math.sin(i*.082)+rand()*28);
       const dx=fuji?clamp(slope*1.25,-60,60):45*Math.cos(i*.078);
       const color=slope>0?'#edf4ff':'#c6daec';
       if(h>0)polygon(c,[i-1,y,i+4,y+1,i+5+dx*.32,y+h*.45,i+dx,y+h,i+dx*.25,y+h*.42],color);
       polygon(c,[i,y,i+8,y+4,i+dx*.72+22,y+105*rand()+31],slope>0?'#f8f6fb29':'#2d4d7026')
     }
   }
   c.fillStyle=grad(c,0,620,0,842,tr.haze+'00',tr.haze+(j===3?'35':'ab'));c.fillRect(0,620,w,222)
 }
 if(dusk&&index!==4){
   for(let i=0;i<(thumb?42:350);i++){
     let x=rand()*w,y=690+rand()*125,b=rand()*32+9;
     if(!thumb){
       c.fillStyle='#252942';c.fillRect(x+b*.54,y-rand()*19,1.7,31);
       c.fillStyle='#fa7569';c.fillRect(x+b*.54,y-4,2,2);
       c.fillStyle='#5e4d68';c.fillRect(x+b*.21,y-4,b*.62,6)
     }
     c.fillStyle=rand()<.5?'#4b435b':'#403d55';c.fillRect(x,y,b,838-y);
     c.fillStyle='#282c3a';c.fillRect(x,y,b*.3,838-y);
     c.fillStyle='#ffca7e';for(let u=x+6;u<x+b;u+=6)for(let v=y+4;v<826;v+=8)if(rand()>.74)c.fillRect(u,v,3,2);
   }
 }
 if(index<=2||index===4)glow(c,sun,sy,283,'#ffecab57');
 if(tr.id===6){
   c.fillStyle='#10123595';c.fillRect(0,0,w,h);
   for(let j=0;j<w*1.6;j++){c.fillStyle=j%3?'#fff0a7':'#6addff';c.fillRect(rand()*w,731+rand()*99,2,4)}
 }
 if(tr.fog>.01&&tr.id!==6){c.fillStyle=tr.haze+(tr.id===3?'ba':'58');c.fillRect(0,0,w,h)}
 if(thumb){
   const b=canvas(560,230);b.drawImage(c.canvas,0,439,w,463,0,0,560,230);
   b.fillStyle=dusk?'#8f5a46':'#697e3e';b.fillRect(0,192,560,40);
   polygon(b,[0,230,260,190,326,190,495,230],'#50505a');
   polygon(b,[0,226,260,190,266,190,79,230],'#ee453e');
   return b.canvas
 }
 return c.canvas
}
let asphaltAtlas;
function asphalt(){
 if(asphaltAtlas)return asphaltAtlas;
 const n=4096,c=canvas(n,n),r=randomSource(1953),a=c.createImageData(n,n),d=a.data;
 // Tileable coarse binder, sub-centimetre aggregate and longitudinal wear.
 const field=Array.from({length:65536},()=>r()-.5);
 const lane=Array.from({length:n},(_,x)=>{
   let k=0;
   for(let p of [167,247,379,589,702,782])k+=Math.exp(-(((x*.25-p)/21)**2));
   return (r()-.5)*7-15*k
 });
 const rock=new Float32Array(2048*2048);
 for(let j=0;j<rock.length;j++)rock[j]=(r()-.5)*39;
 for(let y=0,i=0;y<n;y++){
   const j=(y>>4)<<8,k=(j+256)&65535,v=(y&15)/16;
   for(let x=0;x<n;x++,i+=4){
     const u=(x&15)/16,b=x>>4,e=(b+1)&255;
     const binder=mix(mix(field[j+b],field[j+e],u),mix(field[k+b],field[k+e],u),v);
     const grain=r(),stone=rock[((y>>1)<<11)+(x>>1)];
     const gray=89+lane[x]+binder*21+stone+47*(grain-.5)+(grain<.041?-21:grain>.977?24:0);
     d[i]=gray+stone*.055;d[i+1]=gray+2;d[i+2]=gray+5-stone*.065;d[i+3]=255
   }
 }
 c.putImageData(a,0,0);c.scale(4,4);
 for(let j=0;j<68;j++){
   const x=r()*989+14,y=r()*947+38;
   for(let i=0;i<70;i++){
     c.fillStyle=i%6?'#1d192058':'#eadbcb68';
     c.fillRect(x+(r()+r()-1)*31,y+(r()+r()-1)*59,.4+r()*1.8,.6+r()*3)
   }
 }
 // Fine branching cracks with chipped edges, and paired curved tyre rubs.
 function crack(x,y,theta,n,width){
   c.beginPath();c.moveTo(x,y);const forks=[];
   for(let j=0;j<n;j++){
     let ang=theta+(r()-.5)*1.64,l=1+r()*4;
     x+=Math.cos(ang)*l;y+=Math.sin(ang)*l;theta+=(r()-.5)*.51;
     if(x<8||x>1016||y<8||y>1016)break;
     c.lineTo(x,y);
     if(width>.47&&r()<.076)forks.push([x,y,theta+(r()<.5?1:-1),6+r()*14,.32])
   }
   c.strokeStyle='#19192040';c.lineWidth=width*3;c.stroke();
   c.strokeStyle='#131317af';c.lineWidth=width;c.stroke();
   for(const f of forks)crack(...f)
 }
 for(let j=0;j<11;j++)crack(32+r()*960,47+r()*805,r()*tau,19+r()*40,.46+r()*.4);
 for(let j=0;j<7;j++){
   const x=88+r()*742,y=40+r()*605,q=r()*75-38;
   for(const dx of [0,104])for(let i=0;i<13;i++){
     const px=x+dx+r()*15;
     c.beginPath();c.moveTo(px,y+r()*45);c.quadraticCurveTo(px+q*.17,y+140,px+q,y+268+r()*53);
     c.strokeStyle='#14131e0b';c.lineWidth=1+r()*2;c.stroke()
   }
 }
 asphaltAtlas=c.canvas;return asphaltAtlas
}
// A tree is a set of tapered stems, bent boughs and folded sprays of
// foliage. The software renderer also projects these meshes for its atlas.
function treeShape(tr,detail,variant=0){
 const rand=randomSource(13891+variant*341+tr.biome*38),p=[],rgb=[];
 const snow=tr.id===7,near=detail===2,far=detail===0;
 const hue=tr.biome===2?[220,127,154]:tr.biome===1?[70,101,56]:variant?[39,87,63]:[49,95,59];
 const bark=[94,69,50],frost=[185,206,227];
 const skyLight=.55+.47*tr.light;
 const tint=(a,k)=>a.map(v=>clamp(Math.round(v*k*skyLight),0,255));
 const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];
 const radial=(pt,theta,r,h)=>add(pt,Math.cos(theta)*r,h,Math.sin(theta)*r);
 const lerp=(a,b,t)=>a.map((v,j)=>mix(v,b[j],t));
 function tri(a,b,c,one,two=one,three=two){
   p.push(...a,...b,...c);rgb.push(...one,...two,...three)
 }
 function stem(a,b,r,s,n=4){
   const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
   const v=new THREE.Vector3(1,0,0);
   if(Math.abs(axis.x)>.83)v.set(0,0,1);
   const u=v.clone().cross(axis).normalize();v.crossVectors(axis,u);
   const ring=(pt,r,i)=>new THREE.Vector3(...pt).addScaledVector(v,r*Math.cos(i*tau/n)).addScaledVector(u,r*Math.sin(i*tau/n)).toArray();
   let A=ring(a,r,0),B=ring(b,s,0);
   for(let j=1;j<=n;j++){
     const C=ring(a,r,j),D=ring(b,s,j),c=tint(bark,.53+.26*Math.cos(tau*j/n)+rand()*.32);
     tri(A,C,D,c);tri(A,D,B,c);A=C;B=D
   }
 }
 // Folded, tapered fans. A spine and alternating branchlets break up the
 // silhouette from above and from the side, including in the rear mirrors.
 function fan(a,b,theta,w,light,colour=hue){
   const mid=lerp(a,b,.54),L=radial(mid,theta+1.57,w,-w*.31),R=radial(mid,theta-1.57,w,-w*.33);
   const up=add(mid,0,w*.51,0),dark=tint(colour,light*.55),tip=tint(colour,light*1.28);
   const top=tint(snow?frost:colour,light*(snow?1.09:1.04));
   tri(a,L,up,dark,tint(colour,light*.8),top);tri(a,up,R,dark,top,dark);
   tri(up,L,b,top,dark,tip);tri(up,b,R,top,tip,tint(colour,light*.85));
   if(near){
     const under=add(mid,0,-w*.76,0);
     tri(a,under,b,dark,dark,tip);
     if(snow)tri(L,add(up,0,.002,0),add(b,0,.002,0),tint(frost,light*.78),top,top)
   }
 }
 if(tr.biome===0){
   const trunk=[0,0,0],bare=.115+variant*.043;
   stem(trunk,[0,.77,0],.017,.006,near?9:5);
   stem([0,.76,0],[0,1.017,0],.006,.001);
   const tiers=near?16:far?7:12,n=near?7:far?4:6;
   for(let j=0;j<tiers;j++){
     const k=j/tiers,y=bare+.89*k,span=.244*(1-k)**.81+.013;
     for(let q=0;q<n;q++){
       const angle=j*2.39+(q+rand()*.44)*tau/n,l=span*(.66+.51*rand());
       const base=[0,y+rand()*.05,0],dy=l*(.28*k-.145+rand()*.32)-(1-k)*.015;
       const elbow=radial(base,angle,l*.56,dy*.54-l*.071);
       const end=radial(base,angle,l,dy+.009);
       const light=(.65+k*.51+Math.sin(angle+1)*.126)*(.81+.35*rand());
       if(near){stem(base,elbow,l*.028,.0025,3);stem(elbow,end,.0025,.0006,3)}
       if(far){fan(base,end,angle,l*.47,light);continue}
       fan(base,elbow,angle,l*.194,light*.76);fan(elbow,end,angle,l*.118,light);
       const pairs=near?6:2;
       for(let v=0;v<pairs;v++){
         for(const d of [-1,1]){
           const t=.07+.85*(v+rand()*.64)/pairs;
           const start=t<.56?lerp(base,elbow,t/.56):lerp(elbow,end,(t-.56)/.44);
           const dir=angle+d*(.48+.92*rand());
           const len=l*(.33-.216*t)*(.81+rand()*.41);
           const tip=radial(start,dir,len,len*(.43*k-.65+.81*rand()));
           fan(start,tip,dir,len*(near?.236:.58),light*(.7+rand()*.59));
           if(!near)continue;
           // Tapered needle tufts also extend beyond each primary fan.
           for(let m=0;m<4;m++){
             const t=.52+rand()*.39,root=lerp(start,tip,t);
             const base=radial(root,dir+1.57,len*.092,len*.091);
             const tip2=radial(root,dir+(rand()-.5)*1.44,len*(.46+.47*rand()),len*(rand()*.91-.85+.14*k));
             tri(root,base,tip2,tint(hue,light*.51),tint(snow?frost:hue,light),tint(hue,light*1.35))
           }
           const node=lerp(start,tip,.45);
           for(let m=-1;m<=1;m++){
             const turn=dir+m*.87,point=radial(node,turn,len*.61,len*(.64*rand()-.34));
             const edge=radial(start,turn+.52,len*.21,len*.05);
             tri(node,edge,point,tint(hue,light*.58),tint(hue,light),tint(snow?frost:hue,light*1.32))
           }
         }
       }
     }
   }
   for(let q=0;q<7;q++)fan([0,.898,0],radial([0,.94,0],q*2.41,.03,.067*rand()),q*2.41,.021,1.14);
 }else if(tr.biome===1){
   const crown=[.045,.775,0];stem([0,0,0],[.016,.402,0],.019,.013,near?10:5);stem([.016,.402,0],crown,.014,.011,near?10:5);
   for(let j=0;j<(far?10:17);j++){
     const dir=2.4*j,l=.215+rand()*.142,arch=.28+rand()*.36;
     const n=near?16:far?4:8;
     let prev=crown;
     for(let k=1;k<=n;k++){
       const t=k/n,p=radial(crown,dir,l*t,arch*t*(1-t)-.19*t*j/17+.124*t*(1-j/17));
       if(near)stem(prev,p,.005*(1-t)+.001,.005*(1-t)+.0004,3);
       for(const d of [-1,1]){
         const angle=dir+d*1.22,L=.056*(1-t*.65);
         fan(prev,radial(p,angle,L,-L*(.53+rand()*.66)),angle,L*(near?.23:.58),.7+.6*rand())
       }
       prev=p
     }
   }
 }else{
   stem([0,0,0],[.025,.55,0],.03,.014,near?10:5);
   for(let j=0;j<(far?9:23);j++){
     const theta=j*2.4,k=rand(),a=[.019,.36+rand()*.17,0],b=radial(a,theta,.055+.182*k,.15+rand()*.11);
     const tip=radial(b,theta,.058,.18-.137*k);
     stem(a,b,.014,.009);stem(b,tip,.009,.003);
     for(let q=0;q<(near?28:far?4:10);q++){
       const u=radial(tip,rand()*tau,rand()*.091,rand()*.087-.051);
       const hueScale=.69+rand()*.56;
       fan(u,radial(u,q*1.9,.082,.046),q*1.9,.063,hueScale);
       if(near)for(let k=0;k<4;k++)fan(u,radial(u,k*1.57,.049,.067),k*1.57,.023,hueScale*1.19)
     }
   }
 }
 return {positions:new Float32Array(p),colours:new Uint8Array(rgb)}
}
// Project the same individual branches onto a transparent surface once for
// devices without WebGL. Use distinct trees in each row, not repeated stamps.
function treePortrait(tr,variant=0){
 const {positions:p,colours:rgb}=treeShape(tr,2,variant);
 const w=768,h=1024,c=canvas(w,h),order=[];
 for(let i=0;i<p.length;i+=9)order.push(i);
 order.sort((a,b)=>(p[a+2]+p[a+5]+p[a+8])-(p[b+2]+p[b+5]+p[b+8]));
 for(const i of order){
   const col=(d)=>Math.round((rgb[i+d]+2*rgb[i+3+d]+rgb[i+6+d])/4);
   c.fillStyle='rgb('+col(0)+','+col(1)+','+col(2)+')';
   c.beginPath();
   for(let j=i;j<i+9;j+=3)c.lineTo(w*.5+p[j]*932,h-p[j+1]*950+p[j+2]*72);
   c.fill()
 }
 return c.canvas
}
