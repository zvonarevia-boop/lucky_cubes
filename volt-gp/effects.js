'use strict';
// All renderers use the same timed spectator frames and patch coordinates.
let tribune;
function spectators(){
 if(tribune)return tribune;
 tribune=[];
 for(let frame=0;frame<6;frame++){
   const c=canvas(1024,256),rnd=randomSource(842);
   c.fillStyle='#283244';c.fillRect(0,0,1024,256);
   for(let j=0;j<8;j++){
    c.fillStyle='#616978';c.fillRect(0,j*32+29,1024,3);
    for(let i=0;i<50;i++){
      const x=i*20+10+rnd()*3,t=frame*tau/6+rnd()*3.8+j*.8,h=Math.max(0,Math.sin(t)),y=32*j+17-h*10;
      let shirt=['#e8eaf0','#f23849','#ffbe24','#246bcc','#208e81','#be263f','#859bc3'][rnd()*7|0];
      c.strokeStyle=shirt;c.lineWidth=3;c.beginPath();c.moveTo(x-9,y+8-h*11);c.lineTo(x,y+6);c.lineTo(x+9,y+7-h*10);c.stroke();
      c.fillStyle='#101423';c.fillRect(x-4,y+11,8,7);
      c.fillStyle=shirt;c.fillRect(x-5,y+3,10,11);
      c.fillStyle=['#ffd3b7','#c18c60','#85513f'][rnd()*3|0];c.fillRect(x-3,y-3,6,6);
      c.fillStyle=rnd()>.5?'#161c29':shirt;c.fillRect(x-4,y-4,8,3);
      if((j*50+i)%24===0){c.fillStyle='#eee';c.fillRect(x+8,y-11,1,16);c.fillStyle=shirt;c.fillRect(x+8,y-11,14,7)}
    }
   }
   tribune.push(c.canvas)
 }
 return tribune
}
function crowdFrame(t){return Math.floor(t*10)%6}
function buildHazards(root,tr){
 for(let patch of tr.patches){
   const {s,x,w,l,kind}=patch,wat=kind==='water',frozen=kind==='ice',rnd=randomSource(Math.floor(s));
   const a=tr.at(s,x),geom=new T.CircleGeometry(1,48),pos=geom.attributes.position;
   for(let i=1;i<=48;i++){
     let u=pos.getX(i),v=pos.getY(i),f=1-(rnd()*.18);
     const pt=tr.at(s+v*f*l,x+u*f*w);
     pos.setXYZ(i,pt.x-a.x,0,pt.z-a.z)
   }
   pos.setXYZ(49,pos.getX(1),0,pos.getZ(1));geom.computeVertexNormals();
   const material=new T.MeshStandardMaterial({color:wat?0x658db8:frozen?0xd9edff:0x60351f,metalness:wat?.6:.1,roughness:wat?.03:frozen?.23:1,transparent:true,opacity:wat?.81:.9,side:T.DoubleSide});
   const mesh=new T.Mesh(geom,material);mesh.position.set(a.x,.031,a.z);root.add(mesh);
   const detail=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:wat||frozen?0xe4f6ff:0x321c11,transparent:true,opacity:.48}),22);
   for(let j=0;j<22;j++){
      const z=2*rnd()-1,dx=(2*rnd()-1)*Math.sqrt(1-z*z);
      const pt=tr.at(s+z*l,x+dx*w);
      detail.setMatrixAt(j,new T.Matrix4().makeScale(.06+rnd()*(wat?.66:.18),1,.08+rnd()*.23).setPosition(pt.x,.042,pt.z))
   }
   root.add(detail)
 }
}
function weatherFX(r){
 const canvas=$('fx'),w=Math.min(1100,innerWidth),h=Math.round(w*innerHeight/innerWidth);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const c=canvas.getContext('2d'),t=r.time,tr=r.tr,vis=tr.light;
 c.clearRect(0,0,w,h);
 if(vis<.9){
   c.fillStyle='rgba(4,11,30,'+(1-vis)*.48+')';c.fillRect(0,0,w,h);
   if(tr.fog>.01){
     const f=clamp(tr.fog*17-(r.fogs?.25:0)+(r.lights&&!r.fogs?.045:0),.035,.52);
     c.globalAlpha=f;c.fillStyle=grad(c,0,0,0,h*.73,tr.haze+'3c',tr.haze,tr.haze+'00');c.fillRect(0,0,w,h*.75);c.globalAlpha=1
   }
 }
 if(r.lights||r.fogs){
   c.save();c.globalCompositeOperation='screen';
   for(const d of [-1,1]){
     const x=w/2+d*h*.106,y=h*(profile.high?.509:.461);
     for(const fog of [true,false]){
       if(!(fog?r.fogs:r.lights))continue;
       const far=h*(fog?.408:.316),wid=h*(fog?.33:.183);
       polygon(c,[x-h*.041,y,x+h*.041,y,x+wid,far,x-wid,far],grad(c,0,y,0,far,fog?'#ffcd5b65':'#c3eaff69','#ffffff00'));
       glow(c,x,y-.02*h,h*.106,fog?'#ffcc6848':'#daecff4a')
     }
   }
   c.restore()
 }
 if(tr.precip){
   const snow=tr.precip<0,N=Math.floor(Math.abs(tr.precip)*(w*.21+56));
   const rnd=randomSource(9377);
   c.strokeStyle=snow?'#ffffffb5':'#d9f0ff76';c.lineWidth=snow?2.1:1;
   c.beginPath();for(let i=0;i<N;i++){
     let x=wrap(w*rnd()-t*37+i*22,w),y=wrap(rnd()*h+t*(snow?54:530)*(rnd()+.3)+r.s*.73,h);
     c.moveTo(x,y);c.lineTo(x+(snow?1.5:(x-w*.5)*.021-3),y+(snow?2:10+r.v*.16))
   }c.stroke()
 }
 if((r.hazard||r.hand||Math.abs(r.x)>7.55)&&r.v>5){
   const mud=r.hazard==='mud'||Math.abs(r.x)>7.55;
   c.fillStyle=mud?'#94644897':'#eaf6ff84';
   for(let i=0;i<54;i++){
     const a=wrap(i*.618+t*3,1),x=w/2+(i%2?1:-1)*h*(.15+a*(.14+.24*Math.cos(i*13)));
     c.beginPath();c.arc(x,h*(.78+a*.28-.16*Math.sin(i*a)),a*5+.6,0,tau);c.fill()
   }
 }
 if(r.impact>.5){c.strokeStyle='#ff493d6e';c.lineWidth=r.impact*18;c.strokeRect(0,0,w,h)}
}
