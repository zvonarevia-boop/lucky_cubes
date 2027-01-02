'use strict';
// Riviera di Vento. Coordinates in metres, north = -Z. Only the road
// query uses a nearest segment. The car itself moves in the horizontal plane.
// Port traffic follows the actual road centre lines. Junctions share one clock
// with all the signal heads, including on the guest's machine.
const driftLots=[
 ['Док № 4',-1525,2162,103,82],['Лагуна',-2565,1179,106,82],
 ['Взлётная',-368,1695,119,95],['Арена',768,2112,98,84]
];
const lotAt=(x,z)=>driftLots.find(([,a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);
const roadSurface=name=>['Лесной перевал','Северная связка'].includes(name)?'mud':['Западная петля','Высокая долина'].includes(name)?'gravel':'';
const lightPhase=(t,axis)=>{const u=wrap(t+axis*11,22);return u<8.9?2:u<10.1?1:0};
const streetDist=(a,b)=>Math.hypot(a.px-b.px,a.pz-b.pz);
function roadSample(road,s,sign,side=3){
 const ps=road.ps,L=ps.at(-1).dist;
 const f=clamp(s/L,0,1)*(ps.length-1),k=Math.min(ps.length-2,Math.floor(f)),p=ps[k],q=ps[k+1];
 return {px:mix(p.x,q.x,f-k)+side*p.rx*sign,pz:mix(p.z,q.z,f-k)+side*p.rz*sign,head:p.yaw+(sign<0?Math.PI:0)}
}
// Civilian patrols follow the same lights and lanes as traffic until an
// offence is actually seen. Speed traps work in both directions.
const watchCar=i=>i%7===1;
const pursuitLimit=150/3.6;
function cityFixtures(roads){
 const cameras=[],walks=[],crossings=[],rand=randomSource(21147);
 roads.forEach(({ps,width:w,city,name},index)=>{
   if(!roadSurface(name)){
     const places=city?(index===6?[.354,.752]:[(index%6+.5)/6]):index===14||index===15?[.12,.34,.61,.86]:[.48];
     for(const f of places){
       const p=ps[Math.round((ps.length-1)*f)],side=index%2?1:-1;
       const x=p.x+(w+1.4)*side*p.rx,z=p.z+(w+1.4)*side*p.rz;
       cameras.push({x,z,base:altitude(x,z),cx:p.x,cz:p.z,rx:p.rx,rz:p.rz,side,w,yaw:p.yaw,index})
     }
   }
   if(!city)return;
   for(let j=4;j<ps.length;j+=40){
     const u=ps[j-1],v=ps[j],x=(u.x+v.x)/2,z=(u.z+v.z)/2;
     const a={x,z,w,rx:u.rx,rz:u.rz,axis:index%2};
     crossings.push(a);
     // A pair of pavements per block, plus walkers using the zebra.
     for(let k=0;k<6;k++){
       const crossing=k>=4,side=k%2?1:-1;
       walks.push({...a,id:walks.length,crossing,side,offset:crossing?side*1.1:0,
         delay:crossing?(rand()<.5?22:0)+rand()*.45:rand()*366,
         pace:1.04+rand()*.8,strip:w+2.9+Math.floor(k/2)*1.17,
         size:.92+rand()*.18,coat:Math.floor(rand()*10),skin:Math.floor(rand()*5),
         style:Math.floor(rand()*6),seed:rand()*tau})
     }
   }
 });
 return {cameras,walks,crossings}
}
function roadsideCheck(r,x,z){
 if(r.v<200/3.6||r.sunk)return;
 // Sweep the centre of the car across the camera plane. Merely driving
 // near a post, teleporting or going fast on a nearby street is legal.
 for(const a of r.region.cameras){
   const dx=r.px-a.cx,dz=r.pz-a.cz;
   if(Math.abs(dx)>18||Math.abs(dz)>18)continue;
   const now=dx*a.rz-dz*a.rx,was=(x-a.cx)*a.rz-(z-a.cz)*a.rx;
   if((was<0)===(now<0)||Math.abs(now-was)<.001)continue;
   const t=was/(was-now),side=(mix(x,r.px,t)-a.cx)*a.rx+(mix(z,r.pz,t)-a.cz)*a.rz;
   if(Math.abs(side)>a.w||Math.abs(Math.cos(r.head-a.yaw))<.55)continue;
   if(r.lastTrap===a&&r.time-r.lastPhoto<2)continue;
   r.lastTrap=a;r.lastPhoto=r.time;
   wanted(r,1);r.notice='Камера · '+Math.round(r.v*3.6)+' км/ч';r.noticeUntil=r.time+3
 }
}
function cameraAhead(r){
 const x=Math.sin(r.head),z=-Math.cos(r.head);
 let best=151;
 for(const a of r.region.cameras){
   const u=a.cx-r.px,v=a.cz-r.pz,t=u*x+v*z;
   if(t>0&&t<best&&Math.abs(z*u-x*v)<a.w+3&&Math.abs(x*a.rz-z*a.rx)>.75)best=t
 }
 return best<=150?Math.ceil(best):0
}
function stroll(p,time){
 const t=time-p.delay;
 let s=p.side*p.strip,l,zdir=0,xdir=0;
 if(p.crossing){
   // A green phase for the perpendicular road protects the crossing.
   const u=wrap(t+(1-p.axis)*11,44),dir=u<22?p.side:-p.side,k=u%22;
   const edge=p.w+1.17;
   if(k<8.65){
     s=dir*edge*(1-2*k/8.65);l=p.offset;xdir=-dir
   }else{
     const m=(k-8.65)/(22-8.65);
     s=-dir*(edge+Math.sin(m*Math.PI)*1.36);
     l=p.offset+Math.sin(m*Math.PI)*7.9;zdir=m<.5?1:-1
   }
 }else{
   const u=wrap(t*p.pace,366);
   l=4+Math.min(u,366-u);zdir=u<183?1:-1
 }
 p.x=p.ox+p.rx*s+p.rz*l;p.z=p.oz+p.rz*s-p.rx*l;
 p.head=Math.atan2(p.rx*xdir+p.rz*zdir,p.rx*zdir-p.rz*xdir);
 p.phase=t*(p.crossing&&xdir?11.8:5.7*p.pace)+p.seed;
 p.onRoad=Math.abs(s)<p.w+.45;p.base=p.onRoad?.036:.13
}
// Navigate around the actual oriented footprint. Predict an obstruction
// before reaching it, keep the same passing side, then ease back to the path.
function clearance(p,c){
 const m=streetSpecs[c.id-20],w=(m?.[9]||.985)+.39,l=(m?.[8]||2.42)+.38;
 const sx=Math.sin(c.head),cz=Math.cos(c.head),x=p.x-c.px,z=p.z-c.pz;
 const u=x*cz+z*sx,v=x*sx-z*cz;
 return {w,l,sx,cz,u,v}
}
function updateWalkers(r,dt){
 const active=r.walkers;active.length=0;
 const cars=[r,...r.bots,...r.traffic,...r.cops,...r.foreign].filter(c=>!c.sunk&&!c.dnf&&Math.abs(c.px-r.px)<255&&Math.abs(c.pz-r.pz)<255);
 for(const p of r.people){
   const dx=p.mx-r.px,dz=p.mz-r.pz,age=r.time-p.hit;
   if(age<1.6){
     const t=clamp(age/.59,0,1);
     p.fall=easeHill(t);p.x=p.hx+p.fx*t*(2-t);p.z=p.hz+p.fz*t*(2-t);
     p.base=.045;p.fade=clamp((1.6-age)/.43,0,1);
     if(Math.hypot(p.x-r.px,p.z-r.pz)<211)active.push(p);
     continue
   }
   if(age<17||Math.abs(dx)>320||Math.abs(dz)>320)continue;
   p.fall=0;p.fade=1;
   const lastX=p.x,lastZ=p.z,heading=p.head;
   stroll(p,r.clock20);
   const goalX=p.x,goalZ=p.z,u=p.x-r.px,v=p.z-r.pz;
   if(u*u+v*v>221*221)continue;
   const obs=[];
   let ax=0,az=0,nearest=Infinity;
   for(const car of cars){
     const x=p.x-car.px,z=p.z-car.pz;
     if(Math.abs(x)>32||Math.abs(z)>32)continue;
     const {sx,cz,u:side,v:ahead,w,l}=clearance(p,car);
     const speed=car.v||0;
     if(speed>=3){
       // Leave player contact to the swept physics steps. A moving
       // traffic car still has a solid footprint for people on foot.
       if(car!==r&&Math.abs(side)<w+.6&&Math.abs(ahead)<l+1.5)obs.push(car);
       if(ahead>0&&ahead<Math.min(nearest,32,speed*1.3+3)&&Math.abs(side)<w+2.9){
         nearest=ahead;const push=side>=0?1.72:-1.72;
         ax=cz*push;az=sx*push
       }
       continue
     }
     if(Math.abs(side)>w+4.4||Math.abs(ahead)>l+4.4)continue;
     obs.push(car);
     const across=Math.sin(p.head-car.head),along=Math.cos(p.head-car.head);
     const horizontal=Math.abs(across)>.707;
     const forward=horizontal?side:ahead,limit=horizontal?w:l,ortho=horizontal?ahead:side,extent=horizontal?l:w;
     if(Math.abs(ortho)>extent+.15)continue;
     const aheadDist=forward*Math.sign(horizontal?across:along);
     const strength=easeHill((limit+3.45-Math.abs(aheadDist))/3.45);
     if(!strength)continue;
     if(p.pass!==car||r.time-p.passing>.2){p.pass=car;p.side=ortho<0?-1:1}
     p.passing=r.time;
     const push=(p.side*(extent+.21)-ortho)*strength;
     ax+=push*(horizontal?sx:cz);az+=push*(horizontal?-cz:sx)
   }
   const step=dt*(nearest===Infinity?2.45:3.2);
   p.du+=clamp(ax-p.du,-step,step);p.dv+=clamp(az-p.dv,-step,step);
   p.x+=p.du;p.z+=p.dv;
   for(const car of obs){
     const {sx,cz,u,v,w,l}=clearance(p,car);
     if(Math.abs(u)>=w||Math.abs(v)>=l)continue;
     const a=w-Math.abs(u),b=l-Math.abs(v);
     if(a<b){p.x+=cz*Math.sign(u||1)*a;p.z+=sx*Math.sign(u||1)*a}
     else{p.x+=sx*Math.sign(v||1)*b;p.z-=cz*Math.sign(v||1)*b}
   }
   p.du=p.x-goalX;p.dv=p.z-goalZ;
   const dist=Math.hypot(p.x-lastX,p.z-lastZ);
   if(dt&&dist<.62&&Number.isFinite(heading)){
     const direction=dist>.002?Math.atan2(p.x-lastX,lastZ-p.z):heading;
     p.head=heading+signed(direction-heading)*(1-Math.exp(-dt*13));
     p.stride=(p.stride??p.phase)+Math.min(.46,dist*4.94);
   }else p.stride=p.phase;
   p.phase=p.stride;p.fright=nearest<Infinity?.78:0;p.stumble=0;
   active.push(p)
 }
}
function knockedDown(r,p,car){
 if(r.time-p.hit<17)return;
 p.hit=r.time;p.hx=p.x;p.hz=p.z;p.fall=0;p.fade=1;
 p.stumble=p.fright=p.du=p.dv=0;p.phase??=0;p.head??=car.head;p.pass=null;
 const travel=clamp((car.v||0)*.05,.36,2.1);
 p.fx=Math.sin(car.head)*travel;p.fz=-Math.cos(car.head)*travel
}
function contactWalkers(r){
 if(r.sunk||r.v<3)return;
 const sn=Math.sin(r.head),cs=Math.cos(r.head),spec=streetSpecs[r.id-20],w=(spec?.[9]||.94)+.21,l=spec?.[8]||2.26;
 for(const p of r.walkers){
   const x=p.x-r.px,z=p.z-r.pz;
   if(Math.abs(x)>4||Math.abs(z)>4||r.time-p.hit<17)continue;
   if(Math.abs(x*cs+z*sn)>w||Math.abs(x*sn-z*cs)>l+.18)continue;
   knockedDown(r,p,r);r.impact=Math.max(r.impact,.21);
   if(r.online)r.walkHits.push(p.id);
   r.incidents.add(p.id);
   if(r.incidents.size>=3&&wanted(r,2)){
     r.notice='Погоня · усиленный патруль';r.noticeUntil=r.time+3
   }
 }
}
function populate(r,level){
 const seed=randomSource(3694);
 r.traffic=Array.from({length:[16,34,54][level]||34},(_,i)=>{
   const index=i%3===2?14+Math.floor(i/3)%13:(i*5+6)%14,road=r.region.roads[index];
   const sign=i%4<2?1:-1,dist=i===0?441:(.06+.88*seed())*road.ps.at(-1).dist;
   const o={i,id:20+(i*7)%10,index,sign,dist,s:0,want:(road.city?10:17)+seed()*9,v:8,hold:0,turn:0,brake:false};
   if(watchCar(i)){
     const slot=Math.floor(i/7);
     Object.assign(o,{watch:true,id:26,index:(6+5*slot)%14,sign:slot%2?1:-1,dist:slot?140+slot*137:918});
     return Object.assign(o,roadSample(r.region.roads[o.index],o.dist,o.sign))
   }
   return Object.assign(o,roadSample(road,dist,sign))
 })
}
function updateTraffic(r,dt){
 const obstacles=[r,...r.bots,...r.traffic];
 for(const a of r.traffic){
   const road=r.region.roads[a.index],L=road.ps.at(-1).dist;
   const sn=Math.sin(a.head),cs=Math.cos(a.head);
   let want=a.want,remaining=a.sign===1?L-a.dist:a.dist;
   if(road.city){
     const dist=wrap(remaining,240);
     if(dist>15&&dist<53&&lightPhase(r.clock20,a.index%2)!==2)want=Math.min(want,Math.sqrt(Math.max(0,10*(dist-19))));
     if(dist<23||dist>222)want=Math.min(want,10)
   }
   for(const b of obstacles){
     if(b===a||b.dnf||b.sunk)continue;
     const x=b.px-a.px,z=b.pz-a.pz;
     if(Math.abs(x)>39||Math.abs(z)>39)continue;
     const ahead=x*sn-z*cs;
     if(ahead>0&&ahead<37&&Math.abs(x*cs+z*sn)<2.13)want=Math.min(want,Math.max(0,(ahead-6)*.83))
   }
   if(road.city)for(const p of r.walkers){
     if(!p.onRoad)continue;
     const dx=p.x-a.px,dz=p.z-a.pz,t=dx*sn-dz*cs;
     if(t>0&&t<34&&Math.abs(dx*cs+dz*sn)<3.1)want=Math.min(want,Math.max(0,(t-4)*.77))
   }
   if(a.hold>r.time)want=0;
   a.brake=want<a.v-.6||want<.5;
   a.v+=clamp(want-a.v,-dt*9,dt*3.4);
   const v=a.v*dt;a.dist+=a.sign*v;a.s+=v;
   if(road.city){
     // Deterministic turns onto perpendicular city streets.
     const passed=a.sign>0?Math.ceil((a.dist-v)/240)*240:Math.floor((a.dist+v)/240)*240;
     if(a.sign*(a.dist-passed)>=0&&Math.abs(a.dist-passed)<=v+.0001&&v>0){
       const end=passed<1||passed>L-1;
       if(end||(++a.turn+a.i)%3===0){
         const axis=a.index%2,k=Math.floor(a.index/2);
         a.index=(axis?passed/240:6-passed/240)*2+1-axis;
         a.dist=(axis?6-k:k)*240;
         a.sign=a.dist===0?1:a.dist===1440?-1:(a.i+a.turn)%2?1:-1
       }
     }
   }else if(a.dist<0||a.dist>L){a.sign*=-1;a.dist=clamp(a.dist,0,L);a.v*=.27}
   if(a.index<14&&(a.dist<0||a.dist>1440)){a.sign=a.dist<0?1:-1;a.dist=clamp(a.dist,0,1440)}
   const p=roadSample(r.region.roads[a.index],a.dist,a.sign);
   a.head=signed(a.head+clamp(signed(p.head-a.head),-dt*2.9,dt*2.9));
   const blend=1-Math.exp(-dt*(a.recover>r.time?0:a.recover>r.time-2?1.8:9));
   a.px=mix(a.px+v*Math.sin(a.head),p.px,blend);
   a.pz=mix(a.pz-v*Math.cos(a.head),p.pz,blend)
 }
}
function initTraffic(r){
 r.clock20=0;r.simWait=0;r.fallen=new Map();r.cops=[];r.foreign=[];r.breaks=[];r.hits=[];
 r.heat=0;r.hiddenTime=0;r.sunk=0;r.nextAlert=0;r.chase=0;
 r.dents=(typeof profile==='undefined'?null:profile.dents?.[r.id])?.slice()||[0,0,0,0];
 r.incidents=new Set();r.puncture=0;r.strip=null;
 r.people=r.region.walks.map(p=>({...p,ox:p.x,oz:p.z,mx:p.x+(p.crossing?0:95*p.rz),mz:p.z-(p.crossing?0:95*p.rx),du:0,dv:0,hit:-99}));
 r.walkers=[];r.walkHits=[];r.lastPhoto=-10;
 populate(r,typeof profile==='undefined'?1:profile.traffic)
}
function hitPanel(r,nx,nz,speed){
 if(speed<2.6)return;
 r.dents??=[0,0,0,0];
 const side=nx*Math.cos(r.head)+nz*Math.sin(r.head),front=nx*Math.sin(r.head)-nz*Math.cos(r.head);
 const i=Math.abs(side)>Math.abs(front)?side>0?3:1:front>0?2:0;
 const prior=r.dents[i];
 r.dents[i]=Math.min(1,prior+(speed-2.6)*((r.watch||r.law) ? .041 : .031)*(1-prior*.73)*(r.armored?.31:1));
 if(r.free&&typeof profile!=='undefined'&&prior!==r.dents[i]){
   profile.dents[r.id]=r.dents.slice();save()
 }
}
function addPatrol(r){
 const n=r.cops.length,block=n===3;
 const angle=r.head+(block?0:Math.PI),dist=block?165:48+n*18;
 const lane=r.region.near(r.px+dist*Math.sin(angle),r.pz-dist*Math.cos(angle),true);
 const head=lane.yaw+(Math.cos(lane.yaw-r.head)<0?Math.PI:0);
 const d=block?0:n%2?3:-3;
 r.cops.push({id:26,law:true,block,px:lane.x+d*Math.cos(head),pz:lane.z+d*Math.sin(head),head:block?head+Math.PI/2:head,s:0,v:block?0:25})
}
function wanted(r,level=1){
 if(r.sunk||r.heat>=level)return false;
 r.heat=level;r.hiddenTime=0;r.chase=0;
 while(r.cops.length<[0,1,2,4][r.heat])addPatrol(r);
 r.cops.forEach((car,i)=>{car.armored=level===3||level===2&&i===1});
 if(level===3)layStrip(r);
 return true
}
function layStrip(r){
 // Follow the current road's arc to keep a roadblock on the tarmac.
 const rad=r.region.near(r.px,r.pz,true),road=r.region.roads.find(a=>a.name===rad.name);
 let index=0,dist=Infinity;
 road.ps.forEach((p,j)=>{const d=(p.x-r.px)**2+(p.z-r.pz)**2;if(d<dist){dist=d;index=j}});
 const dir=Math.cos(road.ps[index].yaw-r.head)>=0?1:-1;
 let p=road.ps[index+dir*27];
 if(!p){
   const target=r.region.near(r.px+Math.sin(r.head)*165,r.pz-Math.cos(r.head)*165,true);
   const yaw=target.yaw;p={...target,rx:Math.cos(yaw),rz:Math.sin(yaw)}
 }
 const w=road.width;
 r.strip={x:p.x,z:p.z,rx:p.rx,rz:p.rz,width:w*.72,at:r.time};
 const block=r.cops[3];
 Object.assign(block,{px:p.x+p.rx*(w-1.6),pz:p.z+p.rz*(w-1.6),head:p.yaw+Math.PI/2,block:true,v:0});
 r.nextStrip=r.time+23
}
function checkStrip(r,oldX,oldZ){
 if(!r.strip||r.sunk||r.heat!==3)return;
 const {x,z,rx,rz,width}=r.strip;
 const dx=r.px-x,dz=r.pz-z,across=dx*rx+dz*rz,along=dx*rz-dz*rx;
 const before=(oldX-x)*rz-(oldZ-z)*rx;
 if(Math.abs(across)<width+.82&&(Math.abs(along)<.8||before*along<0&&Math.abs(before)<3)){
   r.strip=null;r.puncture=r.time+5;r.v*=.54;r.impact=.38;
   r.notice='Шипы · сцепление снижено на 5 с';r.noticeUntil=r.time+5
 }
}
function endChase(r){
 r.cops=[];r.heat=r.chase=r.hiddenTime=0;r.strip=null;r.incidents.clear()
}
function updatePatrol(r,dt){
 if(r.heat===3&&r.time>r.nextStrip&&(!r.strip||Math.hypot(r.px-r.strip.x,r.pz-r.strip.z)>210))layStrip(r);
 if(!r.heat)return;
 let seen=false;
 for(const [i,a] of r.cops.entries()){
   const d=streetDist(r,a);
   if(d<155)seen=true;
   if(a.block&&(d<12||r.time>r.nextStrip-12))a.block=false;
   if(a.block)continue;
   const lane=r.region.near(a.px,a.pz);
   // Close on the projected rear quarter instead of orbiting the target.
   const horizon=clamp(d/Math.max(36,a.v)*.53,.03,.87);
   const flank=(i===0?0:i%2?1:-1)*Math.min(3.1,d*.055);
   let x=r.px+r.ax*horizon+Math.cos(r.head)*flank,z=r.pz+r.az*horizon+Math.sin(r.head)*flank;
   let cap=pursuitLimit;
   const town=a.px>=-1815&&a.px<=-345&&Math.abs(a.pz)<735;
   if(town&&d>40){
     const X=Math.round((a.px+1080)/240)*240-1080,Z=Math.round(a.pz/240)*240;
     const dx=X-a.px,dz=Z-a.pz;
     const vertical=Math.abs(dx)<Math.abs(dz);
     const across=vertical?Math.abs(x-X):Math.abs(z-Z),along=vertical?Math.abs(z-Z):Math.abs(x-X);
     if(across>along&&Math.max(Math.abs(dx),Math.abs(dz))<98)
       cap=Math.min(cap,Math.sqrt(19*19+49*Math.max(0,Math.hypot(dx,dz)-18)));
     if(Math.abs(dx)>15||Math.abs(dz)>15){
       if(Math.abs(dx)<Math.abs(dz)){x=X;z=Z+120*Math.sign(z-a.pz)}
       else{z=Z;x=X+120*Math.sign(x-a.px)}
     }else if(Math.abs(x-a.px)>Math.abs(z-a.pz))z=Z;
     else x=X
   }else if(d>75&&lane&&lane.dist<30){
     const v=Math.cos(lane.yaw-Math.atan2(x-a.px,a.pz-z))<0?-1:1;
     const reach=clamp(a.v*.76,22,47);
     x=lane.x+v*reach*Math.sin(lane.yaw);z=lane.z-v*reach*Math.cos(lane.yaw)
   }
   const turn=signed(Math.atan2(x-a.px,a.pz-z)-a.head);
   const yawRate=clamp(4.5-.043*a.v,1.95,4.35);
   a.head=signed(a.head+clamp(turn,-dt*yawRate,dt*yawRate));
   const target=Math.min(cap,pursuitLimit/(1+1.8*Math.max(0,Math.abs(turn)-.12)**1.4));
   a.brake=target<a.v-1;
   a.v=clamp(a.v+clamp(target-a.v,-dt*29,dt*15.8),0,pursuitLimit);
   const px=a.px+a.v*Math.sin(a.head)*dt,pz=a.pz-a.v*Math.cos(a.head)*dt;
   const wall=r.region.objects(px,pz).find(o=>o.w&&Math.abs(px-o.x)<o.w/2+1&&Math.abs(pz-o.z)<o.d/2+1);
   if(wall){
     const side=Math.abs(a.px-wall.x)>wall.w/2;
     hitPanel(a,side?Math.sign(a.px-wall.x):0,side?0:Math.sign(a.pz-wall.z),a.v*Math.abs(side?Math.sin(a.head):Math.cos(a.head)));
     a.v*=.55;
     a.head=Math.abs(a.px-wall.x)>wall.w/2?z>a.pz?Math.PI:0:x>a.px?Math.PI/2:-Math.PI/2
   }else{a.px=clamp(px,-3249,3249);a.pz=clamp(pz,-2579,2325);a.s+=a.v*dt}
 }
 r.hiddenTime=seen?0:r.hiddenTime+dt;
 r.chase+=dt;
 if(r.hiddenTime>=30)endChase(r);
}
function collideStreet(r,a){
 const x=r.px-a.px,z=r.pz-a.pz,d=Math.hypot(x,z);
 if(d>6)return;
 const bounds=o=>{
   const dx=Math.sin(o.head),dz=-Math.cos(o.head),s=streetSpecs[o.id-20];
   return {dx,dz,w:s?s[9]:.97,h:s?s[8]-.12:2.27}
 };
 const A=bounds(r),B=bounds(a);
 let depth=Infinity,nx=0,nz=0;
 for(const [u,v] of [[A.dx,A.dz],[A.dz,-A.dx],[B.dx,B.dz],[B.dz,-B.dx]]){
   const proj=q=>q.h*Math.abs(u*q.dx+v*q.dz)+q.w*Math.abs(u*q.dz-v*q.dx);
   const dot=x*u+z*v,overlap=proj(A)+proj(B)-Math.abs(dot);
   if(overlap<=0)return;
   if(overlap<depth){depth=overlap;nx=u*Math.sign(dot||1);nz=v*Math.sign(dot||1)}
 }
 const force=Math.max(0,(a.v*B.dx+(a.pushX||0)-r.ax)*nx+(a.v*B.dz+(a.pushZ||0)-r.az)*nz);
 const share=a.armored?.24:a.block?.29:.56;
 const shift=depth+.002;
 r.px+=nx*shift*(1-share);r.pz+=nz*shift*(1-share);
 a.px-=nx*shift*share;a.pz-=nz*shift*share;
 a.recover=r.time+.52;
 if((a.watch||a.law)&&force>2.6&&-(r.ax*nx+r.az*nz)>2.5&&wanted(r,3)){
   r.notice='Таран полиции · дорожные шипы';r.noticeUntil=r.time+3
 }
 if(force>1&&!(a.lock>r.time)){
   const push=clamp(force*share*1.07,0,34);
   a.pushX=-nx*push;a.pushZ=-nz*push;
   a.turnHit=clamp((nx*B.dz-nz*B.dx)*force*.046,-1.7,1.7);
   r.v=Math.max(0,r.v-force*(1-share));r.spin+=clamp((nx*A.dz-nz*A.dx)*force*.053,-1.47,1.47);
   r.impact=Math.min(1,force/33);a.lock=r.time+.49;
   hitPanel(r,nx,nz,force);
   if(a.law||a.watch)hitPanel(a,-nx,-nz,force);
   if(!a.law){
     a.hold=r.time+.72;a.v*=.54;
     if(r.online&&!r.host)r.hits.push(a.i)
   }else a.v*=.34
 }
}
function trafficTick(r,dt){
 // A guest can keep driving after the host leaves. Match the last network
 // poses to the local lanes once, including a different host traffic density.
 if(r.bots[0]?.dnf&&!r.soloTraffic){
   r.soloTraffic=true;r.foreign.length=0;
   if(!r.host){
     const old=r.traffic;
     populate(r,old.length<=16?0:old.length>34?2:1);
     for(const a of r.traffic){
       const b=old[a.i];if(!b)continue;
       let best=Infinity;
       r.region.roads.forEach(({ps},index)=>{
         for(const pt of ps){
           const d=(pt.x-b.px)**2+(pt.z-b.pz)**2;
           if(d<best){best=d;a.index=index;a.dist=pt.dist;a.sign=Math.cos(b.head-pt.yaw)<0?-1:1}
         }
       });
       Object.assign(a,{id:b.id,px:b.px,pz:b.pz,head:b.head,v:b.v})
     }
   }
 }
 r.clock20+=dt;r.simWait+=dt;
 if(r.simWait>=1/30-1e-6){
   const step=r.simWait;r.simWait=0;
   updateWalkers(r,step);
   if(!r.online||r.host||r.bots[0]?.dnf)updateTraffic(r,step);
   updatePatrol(r,step)
 }
 contactWalkers(r);
 for(const group of [r.traffic,r.cops,r.foreign])for(const a of group){
   if(a.tx!=null&&!(a.recover>r.time)){
     a.px=mix(a.px+a.v*Math.sin(a.head)*dt,a.tx,dt*10);
     a.pz=mix(a.pz-a.v*Math.cos(a.head)*dt,a.tz,dt*10);
     a.head=signed(a.head+signed(a.target-a.head)*dt*11);a.s+=a.v*dt
   }
   if(a.recover>r.time-1.3){
     const drag=Math.exp(-dt*3.7);
     a.px+=(a.pushX||0)*dt;a.pz+=(a.pushZ||0)*dt;
     a.head=signed(a.head+(a.turnHit||0)*dt);
     a.pushX=(a.pushX||0)*drag;a.pushZ=(a.pushZ||0)*drag;a.turnHit=(a.turnHit||0)*drag
   }
   if(!r.sunk)collideStreet(r,a)
 }
}
function trafficPacket(r){
 const pack=o=>[o.id,Math.round(o.px*10),Math.round(o.pz*10),Math.round(o.head*100),Math.round(o.v*10),+!!o.brake,+!!o.block];
 const data={c:r.cops.map(pack),d:r.dents,b:r.breaks.splice(0,12),h:r.hits.splice(0,12),w:!!r.sunk};
 data.armor=r.cops.map(a=>!!a.armored);data.cd=r.cops.map(a=>a.dents||null);
 if(r.walkHits.length)data.walk=r.walkHits.splice(0,8);
 if(r.host&&!(r.lastCars>r.time-.099)){
   data.pd=r.traffic.filter(a=>a.watch).map(a=>a.dents||null);
   r.lastCars=r.time;data.t=r.traffic.map(pack);data.time=r.clock20
 }
 return data
}
function receiveTraffic(r,m){
 if(!m||typeof m!=='object')return;
 function update(list,rows,law,max){
   if(!Array.isArray(rows)||rows.length>max||!rows.every(p=>Array.isArray(p)&&p.length===7&&p.every(Number.isFinite)&&streetIds.includes(p[0])))return;
   list.length=rows.length;
   rows.forEach(([id,x,z,ang,v,br,bl],i)=>{
     const tx=clamp(x/10,-3250,3250),tz=clamp(z/10,-2580,2340),target=signed(ang*.01);
     const o=list[i]??={s:0,i};
     if(o.id!==id||Math.hypot(o.px-tx,o.pz-tz)>45&&!(o.recover>r.time-1))Object.assign(o,{px:tx,pz:tz,head:target});
     Object.assign(o,{id,tx,tz,target,v:clamp(v/10,0,law?pursuitLimit:56),brake:!!br,block:!!bl,law,watch:!law&&watchCar(i)})
   })
 }
 update(r.foreign,m.c,true,4);
 if(!r.host&&Number.isFinite(m.time)){r.clock20=m.time;update(r.traffic,m.t,false,54)}
 const applyDamage=(list,rows)=>{
   if(Array.isArray(rows))list.forEach((a,i)=>{
     const row=rows[i];
     if(row===null)delete a.dents;
     else if(Array.isArray(row)&&row.length===4&&row.every(Number.isFinite))a.dents=row.map(k=>clamp(k,0,1))
   })
 };
 applyDamage(r.foreign,m.cd);r.foreign.forEach((a,i)=>a.armored=m.armor?.[i]===true);
 if(!r.host)applyDamage(r.traffic.filter(a=>a.watch),m.pd);
 if(Array.isArray(m.walk))for(const id of m.walk.slice(0,8))if(Number.isInteger(id)&&r.people[id])knockedDown(r,r.people[id],r.bots[0]);
 const o=r.bots[0];o.sunk=!!m.w;
 if(Array.isArray(m.d)&&m.d.length===4&&m.d.every(Number.isFinite))o.dents=m.d.map(x=>clamp(x,0,1));
 if(Array.isArray(m.b))for(const row of m.b.slice(0,12)){
   const [i,dir,speed]=Array.isArray(row)&&row.length===3&&row.every(Number.isFinite)?row:[row,o.head,35];
   if(Number.isInteger(i)&&i>=0&&i<r.region.trees.length+r.region.lamps.length&&!r.fallen.has(i))r.fallen.set(i,{time:r.time,dir:signed(dir),speed:clamp(speed,0,125)})
 }
 if(r.host&&Array.isArray(m.h))for(const i of m.h.slice(0,12)){
   const a=Number.isInteger(i)&&r.traffic[i];if(a&&streetDist(a,o)<30){
     if(a.watch){const d=streetDist(a,o)||1;hitPanel(a,(a.px-o.px)/d,(a.pz-o.pz)/d,Math.max(o.v,a.v))}
     a.hold=r.time+2;a.v=0
   }
 }
}
let sirenGain,sirenTone;
function patrolSound(r,t){
 const near=r?[...r.cops,...r.foreign].reduce((d,a)=>Math.min(d,streetDist(a,r)),290):290;
 if(!sirenGain&&near>=290)return;
 if(!sirenGain){
   sirenGain=ac.createGain();sirenGain.gain.value=0;sirenGain.connect(ac.destination);
   sirenTone=ac.createOscillator();sirenTone.type='triangle';sirenTone.connect(sirenGain);sirenTone.start()
 }
 sirenTone.frequency.setTargetAtTime(810+311*Math.sin(t*5.7),t,.037);
 sirenGain.gain.setTargetAtTime(.047*(1-near/290),t,.075)
}

const portStops=[
 ['Порто-Венто',-1076,358,0],['Дрифт-парк',-485,1150,1.57],
 ['Маяк',-2300,2108,Math.PI/2],['Перевал',2220,-1050,Math.PI*.83],
 ['Обсерватория',2690,480,Math.PI-.42],['Сосновый бор',-2580,-1460,.37]
];
for(const [n,x,z] of driftLots)portStops.push([n,x,z,Math.PI*.5]);
portStops.push(['Автосалон',-1084,581,0]);
const easeHill=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function altitude(x,z){
 const east=easeHill((x-100)/2350);
 const edge=easeHill((Math.max(Math.abs(x)-3140,-z-2470))/1050);
 const north=easeHill((-z-780)/1600);
 const hills=8*Math.sin(x*.006+z*.003)+5*Math.sin(z*.009)+12*Math.cos(x*.004-z*.005);
 return (east*(232+68*Math.cos(z*.0022)+hills*1.35)+north*(78+hills*1.55)+
   22*easeHill((-x-1980)/950)*(1+.3*Math.cos(.006*z)))*easeHill((2270-z)/840)
   +edge*(660+128*Math.sin(x*.014+z*.012)+85*Math.sin(x*.032+z*.028))+Math.min(0,2310-z)*.12
}
const portLimit=[3250,2580,2340];
let portCache;
function coastData(){
 if(portCache)return portCache;
 const roads=[],houses=[],trees=[],lamps=[],wind=[],cells=new Map(),lots=new Map(),rand=randomSource(71753);
 const tile=(x,z)=>Math.floor(x/80)*1000+Math.floor(z/80);
 function insert(set,item,x,z,w,d){
   for(let i=Math.floor((x-w)/80);i<=Math.floor((x+w)/80);i++)
    for(let j=Math.floor((z-d)/80);j<=Math.floor((z+d)/80);j++){
     const k=i*1000+j;
     if(!set.has(k))set.set(k,[]);
     set.get(k).push(item)
    }
 }
 let length=0;
 function road(name,width,points,city=false,closed=false){
   const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),closed);
   curve.arcLengthDivisions=points.length*32;
   const line=curve.getSpacedPoints(Math.ceil(curve.getLength()/6)),ps=[];
   let dist=0;
   line.forEach(({x,z},j)=>{
     const a=line[j-1]||(closed?line.at(-2):line[0]),b=line[j+1]||(closed?line[1]:line[j]),yaw=Math.atan2(b.x-a.x,a.z-b.z);
     const last=ps[j-1];
     if(last){
       const dx=x-last.x,dz=z-last.z,len=Math.hypot(dx,dz);
       dist+=len;
       insert(cells,{a:last,dx,dz,inv:1/(len*len),width,name},(x+last.x)/2,(z+last.z)/2,80,80)
     }
     ps.push({x,z,dist,yaw,rx:Math.cos(yaw),rz:Math.sin(yaw)})
   });
   length+=dist;roads.push({ps,width,name,city});
   if(city)for(let k=5;k<ps.length;k+=7){
     const p=ps[k],d=(k%2?1:-1)*(width+2.25),x=p.x+d*p.rx,z=p.z+d*p.rz;
     if(!crossroad(x,z))lamps.push({x,z,yaw:p.yaw+(d<0?Math.PI:0)})
   }
 }
 const gridDist=x=>Math.abs(wrap(x+120,240)-120);
 function crossroad(x,z){return gridDist(x+1080)<19&&gridDist(z)<19}
 for(let i=0;i<7;i++){
   const x=-1800+i*240,z=-720+i*240;
   road(['Западный проспект','Галерея','Авеню Маре','Бульвар Ветра','Проспект Солнца','Сады','Восточное кольцо'][i],i===3?13:9,[[x,720],[x,-720]],true);
   road(['Верхняя набережная','Квартал фонтанов','Пассаж','Центральная площадь','Пальмовая','Театр','Южный проспект'][i],i===3?13:9,[[-1800,z],[-360,z]],true)
 }
 // Every spur terminates on another route, on a plaza, or at a lookout.
 road('Прибрежное шоссе',10,[[-1800,720],[-2180,800],[-2690,1190],[-2900,1750],[-2760,2090],[-2220,2110],[-1630,2200],[-1080,2170],[-240,2110],[560,2150],[1320,2040],[2040,2110],[2760,1940],[3030,1600],[2860,1000],[2690,480],[2520,140],[2400,0],[1920,-70],[1250,160],[540,0],[-360,0]]);
 road('Горная дуга',9,[[-1800,0],[-2300,-40],[-2860,-480],[-2890,-950],[-2580,-1460],[-2260,-2110],[-1820,-2290],[-1080,-2180],[-100,-2390],[590,-2060],[1200,-2140],[1950,-2260],[2620,-2130],[2920,-1690],[2900,-1200],[3070,-550],[2760,-90],[2400,0]]);
 road('Серпантин',7.9,[[-360,-720],[220,-750],[655,-1080],[1010,-1230],[1170,-1060],[870,-760],[970,-570],[1450,-670],[1950,-1020],[2080,-1360],[1750,-1620],[1850,-1790],[2320,-1580],[2220,-1050],[2530,-900],[2900,-1200]]);
 road('Трасса ветров',8.5,[[-1080,-720],[-1080,-1210],[-1260,-1690],[-1080,-2180]]);
 road('Лесной перевал',7,[[-1800,-720],[-2090,-1150],[-2580,-1460]]);
 road('Морские ворота',10,[[-1080,720],[-1080,1310],[-1250,1660],[-1080,2170]]);
 road('Аэродром',10,[[-360,720],[-360,1150],[-360,1550],[-240,2110]]);
 road('Виражи Санто',8,[[-1080,1310],[-610,1150],[-360,1150],[0,1150],[420,970],[780,1020],[1110,1330],[890,1640],[560,2150]]);
 road('Склоны Лазури',8,[[1250,160],[1330,590],[1670,880],[2050,600],[2690,480]]);
 road('Приморский спуск',8,[[1670,880],[1460,1330],[1690,1640],[2040,2110]]);
 road('Западная петля',7.5,[[-2300,-40],[-2520,320],[-2180,800],[-1910,1330],[-2270,1630],[-2220,2110]]);
 road('Высокая долина',8,[[540,0],[360,380],[610,700],[420,970]]);
 road('Северная связка',7,[[220,-750],[110,-1350],[590,-2060]]);
 road('Каменный мост',7.6,[[-1080,-1210],[-670,-1500],[110,-1350],[655,-1080]]);
 function plaza(x,z){return !!lotAt(x,z)||Math.abs(x+360)<235&&Math.abs(z-1150)<135||Math.abs(x+1080)<92&&Math.abs(z)<92}
 function near(x,z,wide=false){
   let best=Infinity,hit=null;
   const test=q=>{
     const u=clamp(((x-q.a.x)*q.dx+(z-q.a.z)*q.dz)*q.inv,0,1),
       a=q.a.x+q.dx*u,b=q.a.z+q.dz*u,d=(a-x)**2+(b-z)**2;
     if(d<best){best=d;hit={x:a,z:b,yaw:q.a.yaw,width:q.width,name:q.name}}
   };
   for(const q of cells.get(tile(x,z))||[])test(q);
   if(wide&&best>70**2)for(const path of roads)for(let j=1;j<path.ps.length;j++){
     const a=path.ps[j-1],b=path.ps[j],dx=b.x-a.x,dz=b.z-a.z;
     test({a,dx,dz,inv:1/(dx*dx+dz*dz),...{name:path.name,width:path.width}})
   }
   if(hit)hit.dist=Math.sqrt(best);
   return hit
 }
 function house(x,z,w,d,h,kind){
   const b={x,z,w,d,h:kind===0?h*1.41:h,kind,base:altitude(x,z)};
   houses.push(b);insert(lots,b,x,z,w*.5+3,d*.5+3)
 }
 function tree(x,z,h){
   const t={x,z,h,uid:trees.length,base:altitude(x,z),rot:rand()*tau};
   trees.push(t);insert(lots,t,x,z,2,2)
 }
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const a=-1800+i*240,b=-720+j*240;
   for(let u=0;u<3;u++)for(let v=0;v<3;v++){
     const x=a+50+70*u,z=b+50+70*v;
     if(Math.abs(x+1080)<123&&Math.abs(z)<123)continue;
     if((i*3+j)%7===4||rand()<.136){for(let k=0;k<8;k++)tree(x+rand()*48-24,z+rand()*48-24,8+rand()*9);continue}
     const center=1-Math.hypot(x+1080,z)/1100,tower=rand()<center*.46;
     const w=30+rand()*24,d=31+rand()*25,h=tower?52+rand()*116*center:10+Math.floor(rand()*7)*3.7;
     house(x,z,w,d,h,tower?0:1+Math.floor(rand()*3))
   }
 }
 for(const r of roads)if(r.city)for(let k=3;k<r.ps.length;k+=4){
   const p=r.ps[k];
   for(const d of [-1,1]){
     const x=p.x+(r.width+5.4)*d*p.rx,z=p.z+(r.width+5.4)*d*p.rz;
     if(!plaza(x,z)&&!crossroad(x,z)&&rand()>.42)tree(x,z,6+rand()*4)
   }
 }
 for(let i=0;i<8800;i++){
   const x=rand()*6480-3240,z=rand()*4750-2510;
   if(x>-1930&&x< -230&&Math.abs(z)<855||plaza(x,z)||Math.abs(x+360)<293&&Math.abs(z-1150)<195||z>1920&&rand()<.82||x>1350&&rand()<.59)continue;
   const path=near(x,z);
   if(path&&path.dist<path.width+7)continue;
   tree(x,z,6+rand()*15)
 }
 for(let i=0;i<10;i++)wind.push({x:950+i*143,z:420+Math.sin(i*.72)*90});
 for(const [x,z,r] of [[-2220,2205,5],[2800,470,27],...wind.map(b=>[b.x,b.z,2.4])])insert(lots,{x,z,w:r*2,d:r*2},x,z,r+3,r+3);
 insert(lots,{x:-1100,z:583,w:4,d:28},-1100,583,6,18);
 const signals=[],rails=[];
 for(let i=1;i<6;i++)for(let j=1;j<6;j++){
   if(i===3&&j===3)continue;
   for(const axis of [0,1])for(const sign of [-1,1]){
     const x=-1800+240*i,z=-720+240*j,dx=(i===3?14:10)*sign,dz=(j===3?14:10)*sign;
     signals.push({x:x+(axis?-dx:dx),z:z+dz,axis,sign})
   }
 }
 lamps.forEach((p,i)=>{p.uid=trees.length+i;p.lamp=true;insert(lots,p,p.x,p.z,2,2)});
 for(const path of roads)if(['Горная дуга','Серпантин','Приморский спуск','Прибрежное шоссе'].includes(path.name)){
   for(let j=4;j<path.ps.length-4;j++){
     const a=path.ps[j],b=path.ps[j+1];
     if(j%53<13||plaza(a.x,a.z)||roads.some(other=>other!==path&&[other.ps[0],other.ps.at(-1)].some(p=>Math.hypot(p.x-a.x,p.z-a.z)<36)))continue;
     const f=(path.name==='Прибрежное шоссе'?1:-1)*(path.width+1.6);
     const x=a.x+a.rx*f,z=a.z+a.rz*f,dx=b.x+b.rx*f-x,dz=b.z+b.rz*f-z;
     if(near(x,z)?.name!==path.name||plaza(x,z))continue;
     const rail={x,z,dx,dz,rail:true};rails.push(rail);insert(lots,rail,x+dx/2,z+dz/2,6,6)
   }
 }
 return portCache={...cityFixtures(roads),signals,rails,roads,trees,houses,lamps,wind,length,plaza,near,objects:(x,z)=>lots.get(tile(x,z))||[]}
}
class Cruise extends Race{
 constructor(id,manual,remote,host=true,stop=0){
   super(0,id,manual,2,remote,host);
   this.free=true;this.bots=remote?this.bots:[];this.region=coastData();
   this.points=0;this.combo=0;this.chain=0;this.driftTime=0;this.distance=0;this.tip=0;
   initTraffic(this);this.jump(stop);if(remote)this.placeAt(this.bots[0],stop,!host)
 }
 placeAt(o,i,host){
   const [,x,z,head]=portStops[i]||portStops[0];
   o.px=x-(host?0:6)*Math.cos(head);o.pz=z-(host?0:6)*Math.sin(head);o.head=head;
   o.v=o.s=o.slip=0;o.y=altitude(o.px,o.pz)
 }
 jump(i){if(this.sunk)return;this.placeAt(this,i,this.host);this.halt();this.combo=0;this.finishSlide();this.where();updateWalkers(this,0)}
 halt(){this.v=this.slip=this.steer=this.spin=this.ax=this.az=this.revHold=0;this.gear=1;this.reverse=false;this.hand=this.boosting=false}
 get angle(){return 0}
 reset(){
   const p=this.region.near(this.px,this.pz,true);
   this.px=p.x;this.pz=p.z;this.head=signed(p.yaw+(Math.cos(this.head-p.yaw)<0?Math.PI:0));
   this.halt();this.combo=0;this.finishSlide();this.where();this.impact=.12
 }
 where(){
   this.y=altitude(this.px,this.pz);
   const p=this.region.near(this.px,this.pz),square=this.region.plaza(this.px,this.pz);
   this.dirt=!square&&(!p||p.dist>p.width+.75);
   this.surface=!this.dirt&&!square&&p?roadSurface(p.name):'';
   this.area=lotAt(this.px,this.pz)?.[0]||(square?(this.pz>900?'Дрифт-парк':'Площадь Ветра'):!this.dirt?p.name:this.pz>2000?'Побережье':this.px>640?'Предгорья':'Зелёная долина');
 }
 finishSlide(){
   if(this.combo>0){this.points+=Math.floor(this.combo);this.tip=this.time+1.6}
   this.combo=this.chain=this.driftTime=0
 }
 tick(dt,gas,brake,steer,hand=false,nos=false){
   if(dt>.00834){const n=Math.ceil(dt*120);for(let i=0;i<n;i++)this.tick(dt/n,gas,brake,steer,hand,nos);return}
   this.time+=dt;
   if(this.sunk){
     trafficTick(this,dt);
     if(this.time>=this.sunk){
       let best=Infinity,index=0;
       portStops.forEach(([,x,z],i)=>{const d=Math.hypot(x-this.px,z-this.pz);if(d<best){best=d;index=i}});
       this.sunk=0;this.jump(index);this.pin=null
     }
     return
   }
   this.shift=Math.max(0,this.shift-dt);this.impact=Math.max(0,this.impact-2.6*dt);
   const {top,cfg}=this;
   if(this.v<.4){
     if(gas||nos){this.reverse=false;this.revHold=0}
     else if(brake&&!hand){
       this.revHold+=dt;if(this.revHold>.32)this.reverse=true
     }else this.revHold=0
   }
   if(!this.manual){
     if(this.rpm>.975)this.change(1);
     else if(this.gear>1&&this.v<top*ratios[this.gear-1]*.865)this.change(-1)
   }
   useNitro(this,dt,nos,cfg.tank,!brake&&!hand&&!this.reverse);
   const rev=this.reverse,dir=rev?-1:1,drive=rev?brake:gas||this.boosting,stop=rev?gas||nos:brake;
   const limit=rev?12:top*ratios[this.gear]+(this.boosting?cfg.power*1.17:0);
   let force=drive?(rev?5:cfg[5]*launchFactor(cfg,this.v)*(1-.62*(this.v/top)**1.68)*(this.shift?.33:1)):0;
   if(this.boosting)force+=cfg.power;
   if(this.v>limit)force=-8.2;
   if(!drive)force=-1.52-this.v*.026;
   if(stop)force=-24;
   const speed=clamp(this.v/17,0,1);
   this.hand=hand;
   this.steer+=(steer-this.steer)*(1-Math.exp(-dt*7.7));
   const sideways=hand&&speed>.39&&!rev;
   const flat=this.time<this.puncture;
   const grip=cfg[6]*(flat?.48:1)*(this.dirt?.72:this.surface==='mud'?.57:this.surface?.79:1);
   if(this.surface)force-=(this.surface==='mud'?.149:.066)*this.v;
   const turn=dir*this.steer*Math.min(this.v*.157,2.13,42*grip/(this.v+6))*(sideways?1.69:1);
   this.spin+=(turn-this.spin)*(1-Math.exp(-dt*(hand?6.5:9)));
   const slip=-this.steer*(sideways?.97:.15)*speed*(this.dirt?1.23:this.surface==='mud'?1.91:this.surface?1.41:1);
   this.slip+=clamp(slip-this.slip,-dt*2.7,dt*2.7);
   this.head=signed(this.head+this.spin*dt);
   const yaw=this.head+this.slip,sn=Math.sin(yaw),cs=Math.cos(yaw);
   const slope=(altitude(this.px+sn*3,this.pz-cs*3)-this.y)/3;
   force-=slope*dir*8.6+Math.abs(this.slip)*this.v*.087;
   if(hand)force-=drive&&Math.abs(this.steer)>.2?4.7:15;
   if(flat)force-=this.v*.25+Math.max(0,force)*.65;
   if(this.dirt)force-=.9+this.v*.157;
   if(!drive&&!stop&&this.v<.4)force=-4;
   this.v=clamp(this.v+force*dt,0,rev?12:top+cfg.power*1.17);
   this.s+=this.v*dt*dir;this.distance+=this.v*dt;
   this.ax=sn*this.v*dir;this.az=-cs*this.v*dir;
   const oldX=this.px,oldZ=this.pz;
   this.px+=dt*this.ax;this.pz+=dt*this.az;
   roadsideCheck(this,oldX,oldZ);checkStrip(this,oldX,oldZ);
   if(this.pz>=2346){
     this.sunk=this.time+3;this.halt();this.pz=2346;endChase(this);this.puncture=0;this.sliding=false;
     this.combo=0;this.finishSlide();this.where();return
   }
   trafficTick(this,dt);this.contactsFree();this.where();
   this.sliding=!this.dirt&&!rev&&Math.abs(this.slip)>.27&&this.v>8;
   if(this.sliding){
     this.driftTime+=dt;this.chain=1.2;
     this.combo+=dt*this.v*Math.abs(this.slip)*7*Math.min(4,1+Math.floor(this.driftTime/2))
   }else if((this.chain-=dt)<=0)this.finishSlide();
   if(this.pin&&Math.hypot(this.pin.x-this.px,this.pin.z-this.pz)<22){this.pin=null;this.arrived=this.time+2.8}
 }
 contactsFree(){
   const bump=(dx,dz)=>{
     const len=Math.hypot(dx,dz);if(len<.000001)return;
     this.px+=dx;this.pz+=dz;
     const d=-(this.ax*dx+this.az*dz)/len;
     if(d<.1)return;
     hitPanel(this,dx/len,dz/len,d);
     this.impact=Math.max(this.impact,clamp(d/30,.04,1));
     this.v=Math.max(0,this.v-d*.81);
     if(d>3){this.combo=0;this.spin*=.3}
   };
   bump(clamp(this.px,-3250,3250)-this.px,clamp(this.pz,-2580,2346)-this.pz);
   for(const b of this.region.objects(this.px,this.pz)){
     const x=this.px-b.x,z=this.pz-b.z;
     if(b.rail){
       const f=clamp((x*b.dx+z*b.dz)/(b.dx*b.dx+b.dz*b.dz),0,1);
       const u=x-b.dx*f,v=z-b.dz*f,d=Math.hypot(u,v)||.01;
       if(d<1.11)bump(u*(1.11/d-1),v*(1.11/d-1))
     }else if(b.w){
       const dx=b.w*.5+1.5-Math.abs(x),dz=b.d*.5+1.5-Math.abs(z);
       if(dx>0&&dz>0)bump(dx<dz?Math.sign(x||1)*dx:0,dz<=dx?Math.sign(z||1)*dz:0)
     }else{
       const d=Math.hypot(x,z)||.01;
       if(d>=1.38||this.fallen.has(b.uid))continue;
       if(this.v*3.6>=(b.lamp?70:120)){
         const dir=Math.atan2(this.ax-x/d*this.v*.31,this.v*.31*z/d-this.az);
         this.fallen.set(b.uid,{time:this.time,dir,speed:this.v});
         if(this.online)this.breaks.push([b.uid,dir,this.v]);
         hitPanel(this,x/d,z/d,this.v*(b.lamp?.35:.55));
         this.v*=b.lamp?.91:.79;this.impact=.64
       }else bump(x*(1.38/d-1),z*(1.38/d-1))
     }
   }
   const o=this.bots[0];
   if(o&&!o.dnf&&!o.sunk){
     const x=this.px-o.px,z=this.pz-o.pz,d=Math.hypot(x,z)||.01;
     if(d<3.36){bump(x*(3.36/d-1),z*(3.36/d-1))}
   }
 }
}
let atlasBase,atlasRows;
const pxMap=x=>(x+3400)/5,pzMap=z=>(z+2780)/5;
// Build the same atlas in small batches between frames. If the driver
// opens the map early, finish the partially built image only once.
function coastAtlas(){
 if(!atlasBase){
   atlasRows??=buildAtlas();
   while(!atlasRows.next().done){}
   atlasRows=null
 }
 return atlasBase
}
function warmAtlas(){
 if(atlasBase||!window.requestIdleCallback)return;
 window.requestIdleCallback(deadline=>{
   if(atlasBase||state!=='menu')return;
   atlasRows??=buildAtlas();
   const begin=performance.now();
   if(deadline.timeRemaining()>1)do{
     if(atlasRows.next().done){atlasRows=null;return}
   }while(deadline.timeRemaining()>2&&performance.now()-begin<5);
   warmAtlas()
 })
}
function* buildAtlas(){
 const c=canvas(1360,1080),base=canvas(680,540),a=base.createImageData(680,540),r=coastData(),rnd=randomSource(19);
 for(let y=0;y<540;y++){
  if(y%6===0)yield;
  for(let i=0;i<680;i++){
   const x=i*10-3400,z=y*10-2780,h=altitude(x,z),k=4*(i+y*680);
   const v=clamp(1.7*(altitude(x+8,z+8)-h),-16,23)+rnd()*4;
   const sea=z>2340,s=sea?0:Math.min(1,h/275),edge=wrap(h,24)<1.4&&h>1?6:0;
   a.data[k]=sea?13:29+39*s+v+edge;a.data[k+1]=sea?88:63+18*s+v+edge;a.data[k+2]=sea?119:68+29*s+v+edge;a.data[k+3]=255
 }
 }
 base.putImageData(a,0,0);c.drawImage(base.canvas,0,0,1360,1080);
 c.fillStyle='#192e3c88';
 for(const p of r.trees){c.beginPath();c.arc(pxMap(p.x),pzMap(p.z),3,0,tau);c.fill()}
 c.fillStyle='#849199';
 for(const b of r.houses)c.fillRect(pxMap(b.x-b.w*.5),pzMap(b.z-b.d*.5),b.w*.2,b.d*.2);
 c.fillStyle='#7695a1';c.fillRect(pxMap(-595),pzMap(1015),94,54);
 for(const [,x,z,w,d] of driftLots)c.fillRect(pxMap(x-w),pzMap(z-d),w*.4,d*.4);
 c.fillStyle='#d3bb80';c.fillRect(0,pzMap(2315),1360,5);
 c.strokeStyle='#c1e6fd0d';c.lineWidth=1;
 for(let i=0;i<1360;i+=100){c.beginPath();c.moveTo(i,0);c.lineTo(i,1080);c.moveTo(0,i);c.lineTo(1360,i);c.stroke()}
 c.lineCap=c.lineJoin='round';
 for(const back of [1,0])for(const road of r.roads){
   c.strokeStyle=back?'#0c1826':road.city?'#aabeca':roadSurface(road.name)?'#df9a6b':road.width>=9?'#ffcd71':'#edf4f9';
   c.lineWidth=(back?3:0)+(road.city?3:4);
   c.beginPath();for(const p of road.ps)c.lineTo(pxMap(p.x),pzMap(p.z));c.stroke()
 }
 return atlasBase=c.canvas
}
function mapDot(c,x,y,rad,color,h,name){
 c.save();c.translate(x,y);
 c.fillStyle='#101829';c.strokeStyle='#fff';c.lineWidth=rad*.11;c.beginPath();c.arc(0,0,rad,0,tau);c.fill();c.stroke();
 c.fillStyle=color;
 if(h!=null){c.rotate(h);polygon(c,[0,-rad*.9,rad*.66,rad*.61,0,rad*.35,-rad*.66,rad*.61],color)}
 else{c.font='bold '+rad*1.28+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(name,0,1)}
 c.restore()
}
function bigMap(r,stop){
 const c=$('atlas').getContext('2d');
 c.drawImage(coastAtlas(),0,0);
 for(const [x,z,title] of [[-1140,-928,'ПОРТО-ВЕНТО'],[1550,-1980,'ХРЕБЕТ АЛЬТО'],[-2440,712,'ЛАГУНА'],[1170,1820,'ЛАЗУРНЫЙ БЕРЕГ']]){
   c.textAlign='center';c.font='bold 29px Arial';c.fillStyle='#ffffffbe';c.fillText(title,pxMap(x),pzMap(z))
 }
 for(const a of coastData().cameras)radarMark(c,pxMap(a.cx),pzMap(a.cz),10);
 portStops.forEach(([,x,z],i)=>mapDot(c,pxMap(x),pzMap(z),25,i===stop?'#ffca54':i===10?'#6cfff0':i===1||i>=6?'#ffbb51':'#f0fcff',null,i===10?'$':i+1));
 if(r){
   for(const a of [...r.cops,...r.foreign])mapDot(c,pxMap(a.px),pzMap(a.pz),15,'#2083ff',a.head);
   if(r.pin)mapDot(c,pxMap(r.pin.x),pzMap(r.pin.z),24,'#ffb939',null,'✦');
   const b=r.bots[0];
   if(b&&!b.dnf)mapDot(c,pxMap(b.px),pzMap(b.pz),22,'#1adbef',b.head);
   mapDot(c,pxMap(r.px),pzMap(r.pz),22,'#ff304a',r.head)
 }
}
function radarMark(c,x,y,k){
 c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#ffcb53';c.strokeStyle='#1b2731';c.lineWidth=.2;
 c.beginPath();c.roundRect(-1.16,-.72,2.32,1.58,.22);c.fill();c.stroke();
 c.fillStyle='#17273b';c.fillRect(-.72,-1,.86,.27);c.beginPath();c.arc(.18,.04,.48,0,tau);c.fill();c.restore()
}
function coastMap(r){
 const c=$('map').getContext('2d'),k=3.15;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,860,660);c.save();
 c.beginPath();c.roundRect(38,26,790,590,65);c.clip();c.fillStyle='#101d2a';c.fillRect(0,0,860,660);
 c.globalAlpha=.92;c.drawImage(coastAtlas(),pxMap(r.px)-125,pzMap(r.pz)-94,250,188,38,26,790,590);c.globalAlpha=1;
 const marker=(x,z,color,head)=>{
   const a=(x-r.px)*k/5,b=(z-r.pz)*k/5,s=Math.max(1,Math.abs(a)/341,Math.abs(b)/241);
   mapDot(c,433+a/s,321+b/s,34,color,head,'✦')
 };
 for(const a of r.region.cameras)if(Math.hypot(a.cx-r.px,a.cz-r.pz)<480)radarMark(c,433+(a.cx-r.px)*k/5,321+(a.cz-r.pz)*k/5,19);
 for(const a of r.traffic)if(a.watch&&streetDist(a,r)<340)mapDot(c,433+(a.px-r.px)*k/5,321+(a.pz-r.pz)*k/5,20,'#5caaff',a.head);
 if(r.strip)marker(r.strip.x,r.strip.z,'#ff4538',null);
 const o=r.bots[0];if(o&&!o.dnf)marker(o.px,o.pz,'#3fefff',o.head);
 for(const a of [...r.cops,...r.foreign])marker(a.px,a.pz,Math.floor(r.time*4)%2?'#217bff':'#ff3153',a.head);
 for(const i of [1,6,7,8,9,10]){
   const [,x,z]=portStops[i];if(Math.hypot(x-r.px,z-r.pz)<488)mapDot(c,433+(x-r.px)*k/5,321+(z-r.pz)*k/5,26,i===10?'#75ffee':'#ffb82c',null,i===10?'$':'D')
 }
 if(r.pin)marker(r.pin.x,r.pin.z,'#ffcd54',null);
 mapDot(c,433,321,42,'#ff354d',r.head);
 c.restore();c.strokeStyle='#f0fbff99';c.lineWidth=5;c.stroke();
 c.fillStyle='#fff';c.font='bold 46px Arial';c.fillText('С ↑',78,98)
}
function atlasScreen(inDrive=false){
 const r=inDrive?race:null;
 if(inDrive){
   if(state!=='race'||!race.free||race.sunk)return;
   if(dialog==='atlas'){leaveAtlas();return}
   if(dialog)return;
   resetKeys();engine(0,0);
   if(!r.online)state='paused'
 }
 let stop=0;
 const options=portStops.map(([label],i)=>'<button data-drift="'+(i===1||i>=6&&i<10?1:0)+'" data-port="'+i+'"><i>'+(i===10?'$':i+1)+'</i>'+label+'</button>').join('');
 const intro=r?'Нажмите на карту, чтобы поставить метку. Номер места перенесёт вас туда.':'Свободная езда · '+(coastData().length/1000).toFixed(1).replace('.',',')+' км дорог · золотые точки для дрифта';
 const inShop=r&&!r.online&&Math.hypot(r.px+1084,r.pz-581)<34;
 const pick=r?'<div class="mapActions">'+(r.online?'<button id="findPilot">Найти друга</button>':inShop?'<button id="toDealer">Выйти в салон</button>':'')+'<button id="clearPin">Убрать метку</button></div>':
   '<label class="carPick">Машина<select id="tourCar">'+garageCars().map(i=>'<option value="'+i+'">'+cars[i][0]+'</option>').join('')+'</select></label><button id="toDealer">Городские авто · в салон</button>';
 const html='<div class="portGrid"><canvas id="atlas" width="1360" height="1080" aria-label="Карта Порто-Венто"></canvas><div class="places"><p id="portIntro">'+intro+'</p><div id="stops">'+options+'</div>'+pick+'</div></div>';
 const startTrip=()=>{
   const car=+$('tourCar').value;if(!garageCars().includes(car))return;profile.tourId=car;save();
   audioInit();
   openDialog('townLoad','Порто-Венто','<p>Загружаем город, машины и текстуры…</p><div class="loader"></div>',[]);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(dialog!=='townLoad'||state!=='menu')return;
     try{launch(new Cruise(car,profile.manual,null,true,stop))}
     catch(error){
       console.warn('City loading failed',error);
       state='menu';engine(0,0);
       openDialog('storage','Не удалось загрузить город','<p>Попробуйте снизить детализацию в настройках и перезагрузить игру. Сохранение останется на месте.</p>',[['В меню',leaveMenu]])
     }
   }))
 };
 const host=()=>duelScreen(null,true,stop,+$('tourCar').value);
 openDialog('atlas','Порто-Венто',html,r?[['Вернуться к машине',leaveAtlas],['Выйти в меню',leaveMenu]]:[['Ехать',startTrip],['С другом',host],['Назад',closeDialog]]);
 if(!r){$('tourCar').value=tourCar();$('toDealer').onclick=showStreets}
 else if(inShop)$('toDealer').onclick=()=>{leaveMenu();showStreets()}
 const refresh=()=>{
   bigMap(r,r?-1:stop);
   all('[data-port]').forEach((b,j)=>b.setAttribute('aria-pressed',!r&&j===stop))
 };
 refresh();
 function select(i){
   if(r){if(r.sunk)return;r.jump(i);r.pin=null;broadcastPose(true);leaveAtlas()}
   else{stop=i;refresh()}
 }
 all('[data-port]').forEach((b,j)=>b.onclick=()=>select(j));
 $('atlas').onclick=e=>{
   const rect=e.currentTarget.getBoundingClientRect();
   const x=clamp((e.clientX-rect.left)/rect.width*6800-3400,-3240,3240),z=clamp((e.clientY-rect.top)/rect.height*5400-2780,-2560,2330);
   if(!r){
     const ds=portStops.map(([,a,b])=>Math.hypot(a-x,b-z));select(ds.indexOf(Math.min(...ds)));return
   }
   r.pin={x,z};$('portIntro').textContent='Метка · '+distanceTo(r,x,z)+' по прямой';refresh()
 };
 if(r){
   $('clearPin').onclick=()=>{r.pin=null;refresh();$('portIntro').textContent=intro};
   if(r.online)$('findPilot').onclick=()=>{
     if(r.bots[0].dnf){$('portIntro').textContent='Друг вышел из поездки';return}
     r.pin={friend:true,x:r.bots[0].px,z:r.bots[0].pz};leaveAtlas()
   }
 }
}
function leaveAtlas(){
 if(state==='menu'){closeDialog();return}
 resume()
}
function distanceTo(r,x,z){
 const d=Math.hypot(x-r.px,z-r.pz);
 return d<1000?Math.round(d)+' м':(d/1000).toFixed(1).replace('.',',')+' км'
}
function coastHud(r){
 $('hud').classList.toggle('drowned',!!r.sunk);
 $('signal').textContent=r.sunk?'В воде · '+Math.ceil(r.sunk-r.time):'';
 $('wanted').hidden=!r.heat;
 if(r.heat)$('wanted').textContent='Погоня  '+'★'.repeat(r.heat)+(r.hiddenTime>0?'  ·  отрыв '+Math.ceil(30-r.hiddenTime)+' с':'');
 $('district').textContent=r.area;
 $('driftScore').textContent=r.combo>0?'Дрифт  +'+Math.floor(r.combo)+'  ×'+Math.min(4,1+Math.floor(r.driftTime/2)):
   'Дрифт  '+r.points+'  ·  '+(r.distance/1000).toFixed(1).replace('.',',')+' км';
 $('driftScore').classList.toggle('chain',r.combo>0);
 const b=r.bots[0];
 if(b&&!b.dnf){
   $('peerName').textContent='◆ '+b.name+'  ·  '+distanceTo(r,b.px,b.pz);
   if(r.pin?.friend){r.pin.x=b.px;r.pin.z=b.pz}
 }
 $('gearNum').textContent=r.reverse?'R':(r.manual?'M':'A')+r.gear;
 let info='';
 if(r.pin?.friend&&b?.dnf)r.pin=null;
 if(r.pin){
   const diff=signed(Math.atan2(r.pin.x-r.px,r.pz-r.pin.z)-r.head);
   info=['↑','↗','→','↘','↓','↙','←','↖'][wrap(Math.round(diff*8/tau),8)]+'  '+distanceTo(r,r.pin.x,r.pin.z)
 }else if(r.time<r.arrived)info='Вы на месте';
 else if(r.time<r.tip)info='Дрифт · '+r.points+' очков';
 else if(!r.online&&Math.hypot(r.px+1084,r.pz-581)<34)info='Автосалон · '+keyName(profile.keys.atlas);
 else if(r.time<5&&r.v<6)info='Карта  '+keyName(profile.keys.atlas)+'   ·   Ручник  '+keyName(profile.keys.hand);
 else if(r.dirt)info='Вне дороги';
 else if(r.manual&&r.rpm>.95&&r.gear<8)info='Повысьте передачу';
 if(r.surface&&!info)info=r.surface==='mud'?'Грязь · скользко':'Гравий';
 const radar=cameraAhead(r);
 if(r.time<r.noticeUntil)info=r.notice;
 else if(r.strip&&Math.hypot(r.px-r.strip.x,r.pz-r.strip.z)<190)info='Шипы · '+distanceTo(r,r.strip.x,r.strip.z);
 else if(radar)info='Камера через '+radar+' м · 200 км/ч';
 $('hint').textContent=r.sunk?'Возврат к ближайшей точке':info
}
function receiveTrip(q,m){
 if(!race?.free||!q.racing||m.k!=='trip'||!Array.isArray(m.p)||m.p.length!==13||!m.p.every(Number.isFinite))return;
 const [seq,x,z,head,v,ax,az,slip,steer,boost,brake,lights,fogs]=m.p;
 if(seq<=q.lastSeq)return;
 q.lastSeq=seq;receiveTraffic(race,m.city);
 const o=race.bots[0];
 Object.assign(o,{tx:clamp(x,-3250,3250),tz:clamp(z,-2580,2346),heading:signed(head),v:clamp(v,0,140),ax:clamp(ax,-140,140),az:clamp(az,-140,140),
   slip:clamp(slip,-1.3,1.3),steer:clamp(steer,-1,1),boosting:!!boost,brake:!!brake,lights:!!lights,fogs:!!fogs,stamp:Date.now()})
}
function followTrip(r,dt){
 const o=r.bots[0];if(o.dnf||!o.stamp)return;
 const age=clamp((Date.now()-o.stamp)*.001,0,.19),a=Math.hypot(o.tx-o.px,o.tz-o.pz)>48?1:1-Math.exp(-dt*22);
 o.px=mix(o.px+(age<.19?o.ax*dt:0),o.tx+age*o.ax,a);
 o.pz=mix(o.pz+(age<.19?o.az*dt:0),o.tz+age*o.az,a);
 o.head=signed(o.head+signed(o.heading-o.head)*a);o.y=altitude(o.px,o.pz);o.s+=o.v*dt
}

// Shared joint positions for the 3D crowd and the compatibility renderer.
// Each segment is expressed in world metres and has its own cloth colour.
const jackets=['#e64538','#2674bb','#edaf30','#1aa38f','#732e57','#ede9df','#273d58','#a0af6c','#f68153','#9554c3'];
const complexions=['#c6855e','#f2bb8a','#8e563e','#6b402d','#efc2a4'];
function walkerPose(p,part){
 const sn=Math.sin(p.head),cs=Math.cos(p.head),size=p.size;
 const angle=(p.fall||0)*1.566,co=Math.cos(angle),si=Math.sin(angle);
 const point=(x,y,z)=>{
   const flat=z*co+(y-.5)*si;
   return [p.x+size*(x*cs+flat*sn),p.base+size*(y*co+(.19-z)*si),p.z+size*(x*sn-flat*cs)]
 };
 const skin=complexions[p.skin],top=jackets[p.coat],jeans=['#202735','#354263','#88765e','#1c3244'][p.style%4];
 const wave=Math.sin(p.phase)*(1-p.fall),bend=p.stumble,raise=p.fright*(1-p.fall);
 const hips=.939+.031*Math.cos(2*p.phase)-.46*bend;
 const shoulder=hips+.449-.157*bend,lean=.044+raise*.074+.246*bend;
 const hair=['#34251e','#27202a','#8b5936','#362722','#bc884d','#201c1a'][p.style];
 const limb=(from,to,r,c,depth=1,shape='limb')=>part(point(...from),point(...to),r*size,c,depth,shape,p.fade);
 for(const d of [-1,1]){
   const swing=wave*d,up=Math.max(0,Math.cos(p.phase)*d);
   const knee=[d*.106,hips*.55,.184*swing+.11*up+.33*bend],ankle=[d*.118,.096+.135*up,.331*swing-.06*up];
   limb([d*.096,hips,0],knee,.099,jeans);
   limb(knee,ankle,.079,jeans);
   limb(ankle,[ankle[0],ankle[1]-.027,ankle[2]+.16],.065,p.style%3?'#ece7d9':'#20202b');
   const elbow=[d*(.25+.14*raise),shoulder-.262+.154*raise,lean-.175*swing];
   const wrist=[d*(.24+.16*raise),shoulder-.496+.613*raise,lean+.124-.23*swing];
   limb([d*.178,shoulder,lean],elbow,.081,top);
   limb(elbow,wrist,.058,p.style%2?skin:top);
   limb(wrist,[wrist[0],wrist[1]-.064,wrist[2]+.024],.049,skin)
 }
 limb([0,hips-.034,0],[0,hips+.067,0],.18,jeans,.69);
 limb([0,hips+.046,0],[0,shoulder-.045,lean],.214,top,.72,'shirt');
 if(p.style===1||p.style===5)limb([0,hips+.18,-.125],[0,shoulder-.039,lean-.17],.144,'#30354b',.72);
 limb([0,shoulder+.013,lean],[0,shoulder+.153,lean],.073,skin);
 const head=shoulder+.218;
 limb([0,head-.046,lean+.014],[0,head+.046,lean+.008],.122,skin,1,'head');
 limb([0,head+.058,lean-.011],[0,head+.108,lean-.014],.129,p.style===2?top:hair);
 if(p.style===2)limb([0,head+.076,lean+.087],[0,head+.08,lean+.16],.074,top,.29);
 if(p.style===3)limb([0,head+.05,lean-.087],[0,head-.155,lean-.11],.099,hair);
 for(const d of [-1,1]){
   limb([.109*d,head-.019,lean+.013],[.111*d,head+.019,lean+.009],.027,skin,.72,'head');
   limb([.039*d,head+.012,lean+.117],[.055*d,head+.012,lean+.109],.012,'#221b19',.87,'head');
   limb([.013*d,shoulder-.078,lean+.119],[.131*d,shoulder+.013,lean+.103],.018,p.style%2?'#ebe4d9':'#37445b');
   limb([.145*d,shoulder-.015,lean],[.211*d,shoulder-.061,lean],.079,top)
 }
 limb([0,head-.018,lean+.125],[0,head-.034,lean+.142],.025,skin)
}
function radarSign(){
 const c=canvas(256,320);
 c.fillStyle='#ffcb3e';c.beginPath();c.roundRect(0,0,256,320,18);c.fill();
 c.fillStyle='#182331';c.fillRect(6,6,244,308);
 c.fillStyle='#ec332e';c.beginPath();c.arc(128,126,112,0,tau);c.fill();
 c.fillStyle='#faf8f2';c.beginPath();c.arc(128,126,93,0,tau);c.fill();
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#141e25';c.font='900 92px Arial';c.fillText('200',128,132,180);
 c.fillStyle='#ffcf42';c.fillRect(82,256,92,47);c.fillRect(93,247,26,10);
 c.fillStyle='#182331';c.beginPath();c.arc(136,279,18,0,tau);c.fill();
 return c.canvas
}

// The pole pivots as one rigid assembly. A broken tree carries part of the
// impact velocity; after landing its base skids with exponential drag.
function fallPose(a,event,time){
 const t=Math.max(0,time-event.time),lamp=!!a.lamp,v=event.speed||35,dir=event.dir;
 const dur=lamp?.64:clamp(.97-v*.008,.43,.78),u=Math.min(1,t/dur);
 const flight=lamp?0:Math.min(1,t/.76);
 const travel=lamp?0:v*.37*(1-Math.exp(-t*1.68));
 const x=a.x+Math.sin(dir)*travel,z=a.z-Math.cos(dir)*travel;
 const rise=lamp?0:Math.min(2.1,v*.031)*4*flight*(1-flight);
 const bounce=t>dur?.14*Math.abs(Math.sin((t-dur)*11))*Math.exp(-5*(t-dur)):0;
 const angle=(lamp?u*(.24+.76*u):u*(1.36-.36*u))*1.554-bounce;
 return {x,z,y:altitude(x,z)+.07+rise+bounce*.38,angle,dir,settled:t>(lamp?1.6:3.4)}
}
