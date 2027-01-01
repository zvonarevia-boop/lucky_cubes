'use strict';
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function grad(c,x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function polygon(c,points,color){c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill()}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function panorama(index,thumb=false){
 const tr=circuits[index],rand=randomSource(4814+index),w=thumb?768:6144,h=1024,c=canvas(w,h);
 const dusk=tr.biome===1,fuji=tr.biome===2;
 c.fillStyle=grad(c,0,0,0,832,...tr.sky);c.fillRect(0,0,w,h);
 // Painted horizon. Units of the panorama correspond to a radius of 978 m.
 const sun=thumb?527:4050,sy=dusk?678:fuji?599:477;
 for(let i=0;i<(thumb?35:210);i++){
   const x=rand()*w,y=rand()*510+110,s=rand()*153+22;
   c.save();c.translate(x,y);c.scale(1,.17);
   for(let j=0;j<12;j++)glow(c,(rand()-.5)*s*2,rand()*s*.45,s*(.1+rand()*.65),dusk?'#ffcdaf39':'#fffdf633');
   c.restore()
 }
 glow(c,sun,sy,510,dusk?'#ffaf4288':'#fff5b590');glow(c,sun,sy,184,'#fff6ced6');
 c.fillStyle='#fffee9';c.beginPath();c.arc(sun,sy,dusk?43:23,0,tau);c.fill();
 if(tr.id===5||tr.id===3||tr.id===7){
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
 for(let j=0;j<4;j++){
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
function nature(index){
 const c=canvas(512,768),r=randomSource(index*93+4);
 function branch(x,y,xx,yy,s,col){
   c.lineWidth=s;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()
 }
 branch(256,768,256,106,22,'#352f31');
 if(index===1){
   for(let j=0;j<16;j++){
     let x=256,y=150,dx=(j%2?1:-1)*(.35+r()*.65),dy=-r()*.87;
     for(let i=0;i<70;i++){
       let xx=x+dx*3.4,yy=y+dy*5.2;
       branch(x,y,xx,yy,5,'#272634');dy+=.019;
       branch(x,y,x+dx*21,y+(15+54*r())*(1-i/70),5,i%3?'#1e2b33':'#443248');x=xx;y=yy
     }
   }
 }else if(index===0){
   for(let j=0;j<180;j++){
     const y=678-j*3.5,w=(y-33)*(.18+r()*.18),d=j%2?1:-1;
     const col=['#142d29','#1c3e32','#294d37','#34583a','#4d703d'][Math.floor(r()*3+(d>0?1:0)+(j%4===0?1:0))];
     for(let i=0;i<20;i++){
       let x=256+d*w*(i/20),yy=y+(i/20)*w*.36+r()*13;
       polygon(c,[x-d*24,yy-7,x+d*22,yy+r()*28,x+d*7,yy-r()*39-5],col);
     }
   }
 }else{
   for(let j=0;j<33;j++){
     const x=105+r()*300,y=161+r()*290;
     branch(256,637,x,y,8+r()*10,'#482e46');
     for(let i=0;i<260;i++){
       const t=r()*tau,s=r()*106;
       c.fillStyle=['#a4597a','#cc7393','#e68fa6','#ffaec5','#ffd1db'][Math.min(4,Math.floor(r()*3+i/130))];
       c.beginPath();c.arc(x+Math.cos(t)*s,y+Math.sin(t)*s-i*.14,3+r()*15,0,tau);c.fill()
     }
   }
 }
 return c.canvas
}
