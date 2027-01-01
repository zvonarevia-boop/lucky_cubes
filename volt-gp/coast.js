'use strict';
// Riviera di Vento. Coordinates in metres, north = -Z. Only the road
// query uses a nearest segment. The car itself moves in the horizontal plane.
const portStops=[
 ['Порто-Венто',-1076,358,0],['Дрифт-парк',-485,1150,1.57],
 ['Маяк',-2300,2108,Math.PI/2],['Перевал',2220,-1050,Math.PI*.83],
 ['Обсерватория',2690,480,Math.PI-.42],['Сосновый бор',-2580,-1460,.37]
];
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
 function plaza(x,z){return Math.abs(x+360)<235&&Math.abs(z-1150)<135||Math.abs(x+1080)<92&&Math.abs(z)<92}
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
   const b={x,z,w,d,h,kind,base:altitude(x,z)};
   houses.push(b);insert(lots,b,x,z,w*.5+3,d*.5+3)
 }
 function tree(x,z,h){
   const t={x,z,h,base:altitude(x,z),rot:rand()*tau};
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
 return portCache={roads,trees,houses,lamps,wind,length,plaza,near,objects:(x,z)=>lots.get(tile(x,z))||[]}
}
class Cruise extends Race{
 constructor(id,manual,remote,host=true,stop=0){
   super(0,id,manual,2,remote,host);
   this.free=true;this.bots=remote?this.bots:[];this.region=coastData();
   this.points=0;this.combo=0;this.chain=0;this.driftTime=0;this.distance=0;this.tip=0;
   this.jump(stop);if(remote)this.placeAt(this.bots[0],stop,!host)
 }
 placeAt(o,i,host){
   const [,x,z,head]=portStops[i]||portStops[0];
   o.px=x-(host?0:6)*Math.cos(head);o.pz=z-(host?0:6)*Math.sin(head);o.head=head;
   o.v=o.s=o.slip=0;o.y=altitude(o.px,o.pz)
 }
 jump(i){this.placeAt(this,i,this.host);this.halt();this.combo=0;this.finishSlide();this.where()}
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
   this.area=square?(this.pz>900?'Дрифт-парк':'Площадь Ветра'):!this.dirt?p.name:this.pz>2000?'Побережье':this.px>640?'Предгорья':'Зелёная долина'
 }
 finishSlide(){
   if(this.combo>0){this.points+=Math.floor(this.combo);this.tip=this.time+1.6}
   this.combo=this.chain=this.driftTime=0
 }
 tick(dt,gas,brake,steer,hand=false,nos=false){
   if(dt>.00834){const n=Math.ceil(dt*120);for(let i=0;i<n;i++)this.tick(dt/n,gas,brake,steer,hand,nos);return}
   this.time+=dt;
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
   const grip=cfg[6]*(this.dirt?.72:1);
   const turn=dir*this.steer*Math.min(this.v*.157,2.13,42*grip/(this.v+6))*(sideways?1.69:1);
   this.spin+=(turn-this.spin)*(1-Math.exp(-dt*(hand?6.5:9)));
   const slip=-this.steer*(sideways?.97:.15)*speed*(this.dirt?1.23:1);
   this.slip+=clamp(slip-this.slip,-dt*2.7,dt*2.7);
   this.head=signed(this.head+this.spin*dt);
   const yaw=this.head+this.slip,sn=Math.sin(yaw),cs=Math.cos(yaw);
   const slope=(altitude(this.px+sn*3,this.pz-cs*3)-this.y)/3;
   force-=slope*dir*8.6+Math.abs(this.slip)*this.v*.087;
   if(hand)force-=drive&&Math.abs(this.steer)>.2?4.7:15;
   if(this.dirt)force-=.9+this.v*.157;
   if(!drive&&!stop&&this.v<.4)force=-4;
   this.v=clamp(this.v+force*dt,0,rev?12:top+cfg.power*1.17);
   this.s+=this.v*dt*dir;this.distance+=this.v*dt;
   this.ax=sn*this.v*dir;this.az=-cs*this.v*dir;
   this.px+=dt*this.ax;this.pz+=dt*this.az;
   this.contactsFree();this.where();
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
     this.impact=Math.max(this.impact,clamp(d/30,.04,1));
     this.v=Math.max(0,this.v-d*.81);
     if(d>3){this.combo=0;this.spin*=.3}
   };
   bump(clamp(this.px,-3250,3250)-this.px,clamp(this.pz,-2580,2340)-this.pz);
   for(const b of this.region.objects(this.px,this.pz)){
     const x=this.px-b.x,z=this.pz-b.z;
     if(b.w){
       const dx=b.w*.5+1.5-Math.abs(x),dz=b.d*.5+1.5-Math.abs(z);
       if(dx>0&&dz>0)bump(dx<dz?Math.sign(x||1)*dx:0,dz<=dx?Math.sign(z||1)*dz:0)
     }else{
       const d=Math.hypot(x,z)||.01;
       if(d<1.38)bump(x*(1.38/d-1),z*(1.38/d-1))
     }
   }
   const o=this.bots[0];
   if(o&&!o.dnf){
     const x=this.px-o.px,z=this.pz-o.pz,d=Math.hypot(x,z)||.01;
     if(d<3.36)bump(x*(3.36/d-1),z*(3.36/d-1))
   }
 }
}
let atlasBase;
const pxMap=x=>(x+3400)/5,pzMap=z=>(z+2780)/5;
function coastAtlas(){
 if(atlasBase)return atlasBase;
 const c=canvas(1360,1080),base=canvas(680,540),a=base.createImageData(680,540),r=coastData(),rnd=randomSource(19);
 for(let y=0;y<540;y++)for(let i=0;i<680;i++){
   const x=i*10-3400,z=y*10-2780,h=altitude(x,z),k=4*(i+y*680);
   const v=clamp(1.7*(altitude(x+8,z+8)-h),-16,23)+rnd()*4;
   const sea=z>2340,s=sea?0:Math.min(1,h/275),edge=wrap(h,24)<1.4&&h>1?6:0;
   a.data[k]=sea?13:29+39*s+v+edge;a.data[k+1]=sea?88:63+18*s+v+edge;a.data[k+2]=sea?119:68+29*s+v+edge;a.data[k+3]=255
 }
 base.putImageData(a,0,0);c.drawImage(base.canvas,0,0,1360,1080);
 c.fillStyle='#192e3c88';
 for(const p of r.trees){c.beginPath();c.arc(pxMap(p.x),pzMap(p.z),3,0,tau);c.fill()}
 c.fillStyle='#849199';
 for(const b of r.houses)c.fillRect(pxMap(b.x-b.w*.5),pzMap(b.z-b.d*.5),b.w*.2,b.d*.2);
 c.fillStyle='#7695a1';c.fillRect(pxMap(-595),pzMap(1015),94,54);
 c.fillStyle='#d3bb80';c.fillRect(0,pzMap(2315),1360,5);
 c.strokeStyle='#c1e6fd0d';c.lineWidth=1;
 for(let i=0;i<1360;i+=100){c.beginPath();c.moveTo(i,0);c.lineTo(i,1080);c.moveTo(0,i);c.lineTo(1360,i);c.stroke()}
 c.lineCap=c.lineJoin='round';
 for(const back of [1,0])for(const road of r.roads){
   c.strokeStyle=back?'#0c1826':road.city?'#aabeca':road.width>=9?'#ffcd71':'#edf4f9';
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
 portStops.forEach(([,x,z],i)=>mapDot(c,pxMap(x),pzMap(z),25,i===stop?'#ffca54':'#f0fcff',null,i+1));
 if(r){
   if(r.pin)mapDot(c,pxMap(r.pin.x),pzMap(r.pin.z),24,'#ffb939',null,'✦');
   const b=r.bots[0];
   if(b&&!b.dnf)mapDot(c,pxMap(b.px),pzMap(b.pz),22,'#1adbef',b.head);
   mapDot(c,pxMap(r.px),pzMap(r.pz),22,'#ff304a',r.head)
 }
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
 const o=r.bots[0];if(o&&!o.dnf)marker(o.px,o.pz,'#3fefff',o.head);
 if(r.pin)marker(r.pin.x,r.pin.z,'#ffcd54',null);
 mapDot(c,433,321,42,'#ff354d',r.head);
 c.restore();c.strokeStyle='#f0fbff99';c.lineWidth=5;c.stroke();
 c.fillStyle='#fff';c.font='bold 46px Arial';c.fillText('С ↑',78,98)
}
function atlasScreen(inDrive=false){
 const r=inDrive?race:null;
 if(inDrive){
   if(state!=='race'||!race.free)return;
   if(dialog==='atlas'){leaveAtlas();return}
   if(dialog)return;
   resetKeys();engine(0,0);
   if(!r.online)state='paused'
 }
 let stop=0;
 const options=portStops.map(([label],i)=>'<button data-port="'+i+'"><i>'+(i+1)+'</i>'+label+'</button>').join('');
 const intro=r?'Нажмите на карту, чтобы поставить метку. Номер места перенесёт вас туда.':'Свободная езда · '+(coastData().length/1000).toFixed(1).replace('.',',')+' км дорог';
 const pick=r?'<div class="mapActions">'+(r.online?'<button id="findPilot">Найти друга</button>':'')+'<button id="clearPin">Убрать метку</button></div>':
   '<label class="carPick">Болид<select id="tourCar">'+availableCars().map(i=>'<option value="'+i+'">'+cars[i][0]+'</option>').join('')+'</select></label>';
 const html='<div class="portGrid"><canvas id="atlas" width="1360" height="1080" aria-label="Карта Порто-Венто"></canvas><div class="places"><p id="portIntro">'+intro+'</p><div id="stops">'+options+'</div>'+pick+'</div></div>';
 const startTrip=()=>{
   const car=+$('tourCar').value;
   launch(new Cruise(car,profile.manual,null,true,stop))
 };
 const host=()=>duelScreen(null,true,stop,+$('tourCar').value);
 openDialog('atlas','Порто-Венто',html,r?[['Вернуться к машине',leaveAtlas],['Выйти в меню',leaveMenu]]:[['Ехать',startTrip],['С другом',host],['Назад',closeDialog]]);
 if(!r)$('tourCar').value=profile.car;
 const refresh=()=>{
   bigMap(r,r?-1:stop);
   all('[data-port]').forEach((b,j)=>b.setAttribute('aria-pressed',!r&&j===stop))
 };
 refresh();
 function select(i){
   if(r){r.jump(i);r.pin=null;broadcastPose(true);leaveAtlas()}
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
 $('signal').textContent='';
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
 else if(r.time<5&&r.v<6)info='Карта  '+keyName(profile.keys.atlas)+'   ·   Ручник  '+keyName(profile.keys.hand);
 else if(r.dirt)info='Вне дороги';
 else if(r.manual&&r.rpm>.95&&r.gear<8)info='Повысьте передачу';
 $('hint').textContent=info
}
function receiveTrip(q,m){
 if(!race?.free||!q.racing||m.k!=='trip'||!Array.isArray(m.p)||m.p.length!==13||!m.p.every(Number.isFinite))return;
 const [seq,x,z,head,v,ax,az,slip,steer,boost,brake,lights,fogs]=m.p;
 if(seq<=q.lastSeq)return;
 q.lastSeq=seq;
 const o=race.bots[0];
 Object.assign(o,{tx:clamp(x,-3250,3250),tz:clamp(z,-2580,2340),heading:signed(head),v:clamp(v,0,140),ax:clamp(ax,-140,140),az:clamp(az,-140,140),
   slip:clamp(slip,-1.3,1.3),steer:clamp(steer,-1,1),boosting:!!boost,brake:!!brake,lights:!!lights,fogs:!!fogs,stamp:Date.now()})
}
function followTrip(r,dt){
 const o=r.bots[0];if(o.dnf||!o.stamp)return;
 const age=clamp((Date.now()-o.stamp)*.001,0,.19),a=Math.hypot(o.tx-o.px,o.tz-o.pz)>48?1:1-Math.exp(-dt*22);
 o.px=mix(o.px+(age<.19?o.ax*dt:0),o.tx+age*o.ax,a);
 o.pz=mix(o.pz+(age<.19?o.az*dt:0),o.tz+age*o.az,a);
 o.head=signed(o.head+signed(o.heading-o.head)*a);o.y=altitude(o.px,o.pz);o.s+=o.v*dt
}
