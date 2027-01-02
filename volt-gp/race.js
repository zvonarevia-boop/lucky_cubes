'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t, tau=Math.PI*2;
const wrap=(x,L)=>(x%L+L)%L;
function randomSource(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
// IDs 0–7 are retired. Keep the remaining IDs stable in saves and online packets.
const cars={
 // name, colours, number, km/h, acceleration, grip, credits
 8:['Rosso 19','#d61f2a','#114936',19,218,8.6,.89,0,'classic','JCB'],
 9:['Lotus 5','#13141c','#e3bf77',5,263,10,.955,700,'lotus','Special'],
 10:['Spark E','#191e29','#02e0ef',2,283,11.1,1.015,1250,'spark','Qualcomm'],
 11:['Gravity E','#084a7d','#79d9ff',3,294,11.6,1.06,1650,'gravity','ABB'],
 12:['Envision','#092343','#6ff520',7,318,13.1,1.1,2250,'env','Envision'],
 13:['Williams','#151f80','#f6f7ff',55,332,13.7,1.12,3100,'will','ATLASSIAN'],
 14:['Silver 77','#bfccdb','#05e9dd',77,345,14.4,1.15,4150,'silver','PETRONAS'],
 15:['Audi R','#20212a','#ff3017',20,354,15,1.18,5250,'audi','Audi Sport'],
 16:['Papaya 4','#ff8117','#20232c',4,361,15.6,1.21,6500,'papaya','McLaren'],
 17:['Bolide X','#1181cb','#101622',16,385,16.3,1.245,8300,'hyper','BOLIDE']
};
// Boost duration (s), additional acceleration (m/s²), and launch response.
// The short, hard bursts and the long tanks need different braking points.
const drives={
 8:[3.1,5.8,.82],9:[3.8,6.7,.87],10:[4.6,7.4,.93],11:[4.1,8.6,.98],
 12:[5.2,8.1,1.05],13:[4.4,9.9,1.10],14:[5.5,9.4,1.16],
 15:[4.8,11.8,1.22],16:[5.9,11.4,1.29],17:[6.3,13.3,1.35]
};
for(const id of Object.keys(cars))cars[id][7]=Math.round(cars[id][7]*1.4);
function tuned(id,parts={}){
 const c=cars[id].slice(),[tank,power,start]=drives[id];
 const level=k=>clamp(Math.trunc(+parts[k]||0),0,3);
 c[4]+=level('motor')*7;c[5]*=1+.052*level('motor');c[6]*=1+.052*level('tyres');
 if(/^#[0-9a-f]{6}$/i.test(parts.paint))c[1]=parts.paint;
 if(/^#[0-9a-f]{6}$/i.test(parts.trim))c[2]=parts.trim;
 return Object.assign(c,{tank,power,start:start*(1+level('tyres')*.04),sound:level('sound'),sub:!!parts.sub})
}
function launchFactor(cfg,v){return mix(cfg.start,1,clamp((v-8)/18,0,1))}
function sprintTime(id,parts){
 const car=new Race(0,id,false);car.equip(parts);car.bots=[];
 while(car.v<100/3.6&&car.time<12)car.tick(1/120,true,false,0);
 return car.time
}
const circuits=[
 {name:'Альпы',country:'Италия',flag:'it',sky:['#1767ae','#a7d7f0','#ffe9c9'],haze:'#c9dfef',sun:'#fff0cd',green:'#638042',points:[[0,0],[0,-142],[35,-242],[155,-270],[258,-217],[355,-218],[419,-180],[400,-108],[263,-54],[232,7],[291,89],[246,181],[86,197],[6,140],[0,76]]},
 {name:'Ривьера',country:'Франция',flag:'fr',sky:['#494590','#ed7882','#ffcf80'],haze:'#ffc2a3',sun:'#ffd099',green:'#8d8955',points:[[0,0],[0,-180],[30,-277],[109,-247],[167,-140],[216,-164],[295,-285],[376,-254],[427,-119],[406,-15],[337,30],[390,144],[338,218],[218,176],[164,84],[86,113],[10,115],[0,73]]},
 {name:'Фудзи',country:'Япония',flag:'jp',sky:['#4a70b9','#d9c8ef','#ffe7e0'],haze:'#e1d9f6',sun:'#ffe2dd',green:'#687750',points:[[0,0],[0,-155],[-59,-238],[-20,-309],[93,-328],[190,-256],[253,-269],[366,-358],[488,-337],[509,-275],[435,-190],[344,-109],[388,30],[326,101],[227,58],[215,-40],[161,-76],[118,46],[67,164],[9,159],[0,87]]},
 {name:'Хайленд',country:'Британия',flag:'gb',sky:['#526477','#97a8af','#c8d3d4'],haze:'#bdcacc',sun:'#dcdee1',green:'#63724c',points:[[0,0],[0,-196],[61,-256],[151,-227],[197,-135],[255,-97],[308,-177],[405,-255],[486,-238],[529,-131],[471,-54],[306,24],[249,148],[169,147],[86,69],[17,115],[0,73]]},
 {name:'Сахир',country:'Бахрейн',flag:'bh',sky:['#655687','#e37d55','#ffdc99'],haze:'#ffca90',sun:'#ffb780',green:'#c39768',points:[[0,0],[0,-159],[43,-217],[0,-303],[0,-354],[39,-421],[202,-423],[261,-351],[240,-254],[121,-109],[129,-43],[233,-35],[383,-245],[473,-273],[514,-196],[502,117],[441,154],[79,154],[5,106],[0,69]]},
 {name:'Арденны',country:'Бельгия',flag:'be',sky:['#223853','#435872','#acbfd0'],haze:'#a8b7c5',sun:'#adbcca',green:'#425b3b',points:[[0,0],[0,-128],[-79,-236],[-61,-325],[15,-326],[127,-178],[211,-136],[301,-176],[341,-309],[433,-350],[502,-239],[422,-135],[433,-28],[359,41],[269,18],[174,94],[221,202],[158,262],[61,247],[1,156],[0,81]]},
 {name:'Неон',country:'Сингапур',flag:'sg',sky:['#04091f','#20194b','#9e5284'],haze:'#453867',sun:'#b4b1ff',green:'#42445a',points:[[0,0],[0,-210],[53,-260],[164,-270],[230,-210],[301,-260],[376,-206],[322,-142],[179,-137],[137,-84],[177,-35],[403,-35],[469,28],[472,165],[405,222],[275,189],[149,205],[7,111],[0,59]]},
 {name:'Бореал',country:'Финляндия',flag:'fi',sky:['#253761','#7395ad','#b4d7e8'],haze:'#c7dce9',sun:'#d3e6ff',green:'#b4c6ce',points:[[0,0],[0,-208],[48,-273],[191,-262],[290,-389],[411,-398],[467,-328],[425,-249],[310,-209],[268,-144],[340,-73],[487,-41],[569,57],[523,145],[380,157],[249,98],[127,140],[13,157],[0,87]]},
 {name:'Сьерра',country:'Испания',flag:'es',sky:['#403771','#f47955','#ffdc9b'],haze:'#ffce9d',sun:'#ffd798',green:'#94703e',points:[[0,0],[0,-141],[43,-186],[123,-173],[176,-231],[247,-218],[265,-147],[198,-103],[123,-99],[106,-48],[178,-4],[275,-32],[324,7],[314,82],[257,112],[143,68],[102,132],[37,123],[0,76]]},
 {name:'Шторм',country:'Норвегия',flag:'no',sky:['#101932','#516588','#b0c8d8'],haze:'#8099b4',sun:'#b4e4ff',green:'#375645',points:[[0,0],[0,-129],[34,-161],[110,-107],[153,-144],[192,-235],[258,-217],[267,-146],[208,-73],[145,-33],[155,13],[230,9],[312,-44],[351,9],[306,103],[236,113],[163,77],[96,154],[27,138],[0,70]]}
];
// Weather, foliage, daylight, atmospheric extinction, precipitation, surface grip.
const climates=[
 ['Ясно',0,1,.005,0,1],['Закат',1,.84,.006,0,1],['Облачно',2,.87,.008,0,.98],
 ['Густой туман',0,.66,.033,0,.88],['Пыльная мгла',1,.78,.012,0,.93],
 ['Ливень',0,.58,.016,1,.8],['Ночной дождь',1,.35,.011,.64,.86],['Снег и туман',0,.68,.025,-1,.74],
 ['Жаркий закат',1,.91,.007,0,.96],['Шквал и дождь',0,.55,.013,1.15,.76]
];
const selectable=Object.keys(cars).map(Number);
function prizeFor(laps,place,field,manual,stage=0){
 const podium=(field-place)*100+(place===1?200:0);
 return Math.round((450+podium+(place===1?260:70)*stage)*laps/2)+(manual?150:0)
}
// Each event has a stable grid, independent of the player's purchase.
const fields=[
 [8,8,8,8,8,8,8],[8,9,8,9,10,10,11],[8,9,9,10,10,11,12],
 [9,9,10,11,11,12,13],[9,10,11,12,12,13,14],[10,11,12,12,13,14,15],
 [11,12,12,13,14,15,16],[12,13,13,14,15,16,17],[13,13,14,15,16,16,17],[13,14,15,15,16,17,17]
];
const paceByStage=[.86,.786,.815,.837,.86,.883,.902,.922,.946,.965];
const pilots=['Лео','Ника','Кай','Вега','Марк','Алиса','Рэй'];
const signed=a=>Math.atan2(Math.sin(a),Math.cos(a));
// A shared longitudinal section controls the visible shoreline and both tyres.
function shore(p,u){
 const a=p.s*.071,edge=Math.sqrt(Math.max(0,1-u*u));
 const offset=.151*Math.sin(a+5*u)+.076*Math.sin(13*u+.31*a);
 const span=edge*(.91+.108*Math.sin(a+11*u)+.086*Math.cos(21*u-a)+.034*Math.cos(43*u+a));
 return [p.x+(offset-span)*p.w,p.x+(offset+span)*p.w]
}
const gripAt=(tr,s,x)=>{
 for(const patch of tr.patches){
   if(Math.abs(s-patch.s)>=patch.l)continue;
   const u=(s-patch.s)/patch.l;
   if(patch.kind==='water'){
     const [lo,hi]=shore(patch,u);
     if(x+.79>lo&&x-.79<hi)return 'water'
   }else if(u*u+((x-patch.x)/patch.w)**2<1)return patch.kind
 }
 return ''
};
function poolDepth(tr,s,x){
 for(const p of tr.patches){
   if(p.kind!=='water'||Math.abs(s-p.s)>=p.l)continue;
   const u=(s-p.s)/p.l,[lo,hi]=shore(p,u);
   const wheel=d=>clamp(Math.min(x+.79*d-lo,hi-x-.79*d)*1.32,0,1)*Math.sqrt(1-u*u);
   return [wheel(-1),wheel(1)]
 }
 return [0,0]
}
function raceGap(o,r){return wrap(o.s-r.s+r.tr.L*.5,r.tr.L)-r.tr.L*.5}
// Arc length sampling keeps speed and wheel travel independent of the spline knots.
for(const tr of circuits){
 const rank=circuits.indexOf(tr);
 const original=tr.points.map(([x,z])=>new THREE.Vector3(x,0,z));
 const legacy=new THREE.CatmullRomCurve3(original,true);legacy.arcLengthDivisions=4096;
 tr.oldL=legacy.getLength();
 // Shorter stages and decreasing corner radii. Keep the start/finish straight.
 const softened=original.map((p,i)=>{
   if(i===0||i===1||i===original.length-1)return p;
   const by=[.38,.46,.54,.23,.04,.325,.148,.07,.04,0][rank];
   return p.clone().lerp(original[i-1].clone().lerp(original[i+1],.5),by)
 });
 softened.splice(1,0,original[1].clone().multiplyScalar(.56));
 const spline=new THREE.CatmullRomCurve3(softened,true);
 spline.arcLengthDivisions=4096;
 const scale=(2745-rank*130)/spline.getLength();
 for(const p of softened)p.multiplyScalar(scale);
 spline.updateArcLengths();
 spline.arcLengthDivisions=4096;
 const L=tr.L=spline.getLength(),n=Math.ceil(L);
 const ps=tr.ps=spline.getSpacedPoints(n);
 for(let i=0;i<n;++i){
   const f=ps[(i+2)%n].clone().sub(ps[(i+n-2)%n]).normalize();
   ps[i].rx=-f.z; ps[i].rz=f.x;
 }
 ps[n]=ps[0];
 tr.at=function(s,x=0){
   const v=wrap(s,L)*n/L,i=Math.min(v|0,n-1),t=v-i,a=ps[i],b=ps[i+1],rx=mix(a.rx,b.rx,t),rz=mix(a.rz,b.rz,t);
   return {x:mix(a.x,b.x,t)+rx*x,z:mix(a.z,b.z,t)+rz*x,rx,rz,yaw:-Math.atan2(rz,rx)};
 };
 for(let i=0;i<n;i++){
   const a=ps[(i+n-10)%n],b=ps[(i+10)%n];
   ps[i].k=(a.rx*b.rz-a.rz*b.rx)/20;
 }
 tr.id=circuits.indexOf(tr);
 const [weather,biome,light,fog,precip,grip]=climates[tr.id];
 Object.assign(tr,{weather,biome,light,fog,precip,grip,patches:[]});
 const rand=randomSource(333+tr.id);
 const num=[0,0,3,7,5,12,10,9,10,15][tr.id];
 for(let i=0;i<num;i++){
   const kind=tr.id===7?'ice':tr.id===4||tr.id===8||(!precip&&i%2===0)||tr.id===5&&i%4===0?'mud':'water';
   tr.patches.push({kind,s:95+(i+.16+rand()*.65)*(L-175)/num,x:(rand()-.5)*9.4,w:1.55+rand()*1.7,l:5+rand()*10});
 }
 tr.curve=s=>ps[Math.floor(wrap(s,L)*n/L)].k;
 tr.limit=(s,grip=1)=>Math.min(102,Math.sqrt(33*grip/(Math.abs(tr.curve(s))+.00036)));
 const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z);
 tr.minX=Math.min(...xs);tr.minZ=Math.min(...zs);tr.w=Math.max(...xs)-tr.minX;tr.h=Math.max(...zs)-tr.minZ;
}
const shoulderDrag=.62;
// Half length, half width and forward centre offset of each body in metres.
const footprints={
 8:[2.21,.92,.085],9:[2.52,1.12,.09],10:[2.51,1.08,.105],11:[2.51,1.08,.105],
 12:[2.51,1.10,.105],13:[2.58,1.08,.08],14:[2.58,1.10,.08],15:[2.58,1.12,.08],
 16:[2.58,1.14,.08],17:[2.51,1.12,.115]
};
const ratios=[0,.263,.402,.53,.648,.75,.848,.935,1];
// Shared tank accounting, including the recovery delay after a burst.
function useNitro(o,dt,pressed,tank,allowed=true){
 if(!pressed)o.emptyTank=false;
 o.boosting=!!pressed&&allowed&&!o.emptyTank&&o.nitro>0;
 if(o.boosting){
   o.nitro=Math.max(0,o.nitro-dt);o.cooldown=2.8;
   if(!o.nitro)o.emptyTank=true
 }else if(o.cooldown>0)o.cooldown-=dt;
 else o.nitro=Math.min(tank,o.nitro+dt*tank/15)
}
class Race {
 constructor(track,car,manual,laps=2,remote=null,host=true) {
   this.tr=circuits[track];this.cfg=tuned(car);this.manual=manual;this.laps=laps;this.id=car;
   this.equip();
   Object.assign(this,{s:0,x:remote&&!host?-2.5:2.5,v:0,dx:0,gear:1,time:0,lap:1,lapStart:0,lastLap:0,best:Infinity,place:remote?1:8,shift:0,impact:0,steer:0,finished:false,head:-this.tr.at(0).yaw,slip:0,spin:0,stuck:false,hand:false,hazard:'',lights:false,fogs:false,online:!!remote,host});
   const lineup=fields[track];
   this.bots=remote?[{...remote,s:0,x:-this.x,v:0,dx:0,remote:true,angle:0}]:
    Array.from({length:7},(_,i)=>({id:lineup[i],nitro:drives[lineup[i]][0],boosting:false,name:pilots[i],x:i%2?2.5:-2.5,lane:i%2?2.5:-2.5,s:7*(i+1),v:0,skill:[.898,.936,.915,.96,.976,.945,.995][i],bold:[.42,.87,.21,.76,.53,.99,.69][i],dx:0,drift:0}));
 }
 equip(parts={}){
   this.cfg=tuned(this.id,parts);this.top=this.cfg[4]/3.6;
   this.nitro=clamp(this.nitro??this.cfg.tank,0,this.cfg.tank);
   this.cooldown=this.cooldown||0;this.boosting=false
 }
 change(dir){
   const g=this.gear+dir;
   if(g>=1&&g<=8&&this.shift<.06&&this.v<=this.top*ratios[g]*1.07){this.gear=g;this.shift=.115}
 }
 get rpm(){return clamp(this.v/(this.top*ratios[this.gear]),.17,1)}
 get angle(){return signed(this.head+this.tr.at(this.s).yaw)}
 get end(){return this.laps*this.tr.L}
 reset(){
   this.x=0;this.slip=this.v=this.spin=this.dx=0;this.gear=1;this.stuck=false;
   this.head=-this.tr.at(this.s).yaw;this.impact=.22;this.shove=0;this.wall=null;
   for(const o of this.bots)o.avoidUntil=0;
   this.contacts(1/120)
 }
 // Resolve a pair in world space. Test both oriented footprints, so the
 // wings, flanks and nose still block contact during a spin or a drift.
 contactWith(b,dt,a=this){
   if(a.finished||a.finish||b.finish||b.dnf||a.dnf)return false;
   const tr=this.tr,ds=Math.abs(b.s-a.s);
   if(Math.min(ds%tr.L,tr.L-ds%tr.L)>12||Math.abs(a.x-b.x)>7.2)return false;
   const A=this.body(a),B=this.body(b);
   const dx=B.x-A.x,dz=B.z-A.z;
   if(dx*dx+dz*dz>36)return false;
   let depth=Infinity,nx=0,nz=0;
   for(let i=0;i<4;i++){
     const body=i<2?A:B,other=i<2?B:A;
     const x=i%2?-body.fz:body.fx,z=i%2?body.fx:body.fz;
     const d=dx*x+dz*z;
     const overlap=(i%2?body.width:body.length)+other.length*Math.abs(other.fx*x+other.fz*z)
        +other.width*Math.abs(other.fx*z-other.fz*x)-Math.abs(d);
     if(overlap<=0)return false;
     if(overlap<depth){
       depth=overlap;
       const dir=Math.sign(d)||(this.host?1:-1);
       nx=x*dir;nz=z*dir
     }
   }
   const approach=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz;
   // The correction acts only along the contact normal. If the wall
   // traps one vehicle, apply the rest to the free one.
   const separate=(o,body,d)=>{
     const x=o.x,s=o.s,side=(nx*body.at.rx+nz*body.at.rz),ahead=nx*body.at.rz-nz*body.at.rx;
     o.x=clamp(x+d*side,-10.55,10.55);
     o.s=clamp(s+d*ahead/body.scale,0,this.end);
     return ((o.x-x)*side+(o.s-s)*body.scale*ahead)
   };
   const offset=depth+.001;
   const moved=-separate(a,A,-offset*.5);
   const rest=offset-moved-separate(b,B,offset-moved);
   if(rest>.0001)separate(a,A,-rest);
   if(approach>0){
     const impulse=approach*(approach>3?.565:.5);
     const push=(o,body,force)=>{
       const side=force*(nx*body.at.rx+nz*body.at.rz),ahead=force*(nx*body.at.rz-nz*body.at.rx);
       const long=o===this?Math.cos(this.angle+this.slip):o.remote?Math.cos(o.angle):1;
       const dv=ahead*long+side*(o===this?Math.sin(this.angle+this.slip):o.remote?Math.sin(o.angle):0);
       o.v=clamp(o.v+dv,0,Math.max(o.v,o===this?this.top:cars[o.id][4]/3.6));
       o.shove=clamp((o.shove||0)+side,-19,19);
       o.dx=clamp(o.dx+side,-112,112)
     };
     push(a,A,-impulse);push(b,B,impulse);
     if(b.remote&&approach>2){
       // Don't apply the same hit twice when pre-impact poses arrive late.
       b.push={at:this.time,v:b.v,dx:b.dx,ds:b.v*Math.cos(b.angle)/B.scale}
     }
     if(a===this){
       this.impact=Math.max(this.impact,clamp(approach*.009,0,.4));
       if(approach>12){
         const front=nx*A.fx+nz*A.fz,side=nz*A.fx-nx*A.fz;
         const i=Math.abs(front)>Math.abs(side)?front>0?0:2:side>0?1:3;
         lightDent(this,i,Math.min(.034,(approach-10)*.00085))
       }
     }
   }
   if(a===this&&!b.remote){
     b.avoidUntil=this.time+.66;
     b.avoid=Math.sign(b.x-a.x)||(a.x>0?-1:1)
   }
   return true
 }
 body(o){
   const at=this.tr.at(o.s,o.x),local=o===this;
   const angle=local?this.angle:o.remote?o.angle:(o.bodyTurn||0)*.012+(o.drift||0);
   const heading=angle-at.yaw,fx=Math.sin(heading),fz=-Math.cos(heading);
   const [length,width,offset]=footprints[o.id];
   const scale=1-clamp(this.tr.curve(o.s)*o.x,-.32,.32);
   const along=local?o.v*Math.cos(angle+o.slip):o.remote?o.v*Math.cos(angle):o.v*scale*Math.cos((o.drift||0)*.81);
   return {x:at.x+fx*offset,z:at.z+fz*offset,fx,fz,length,width,at,scale,
     vx:at.rx*o.dx+at.rz*along,vz:at.rz*o.dx-at.rx*along}
 }
 contacts(dt){
   // A push may create a second contact in a tightly packed group.
   const bots=this.bots;
   for(let pass=0;pass<6;pass++){
     let touched=false;
     for(let i=0;i<bots.length;i++){
       const b=bots[i];
       if(b.finish||b.dnf)continue;
       for(let j=0;j<i;j++)if(this.contactWith(b,dt,bots[j]))touched=true;
       if(this.contactWith(b,dt))touched=true
     }
     if(!touched)break
   }
 }
 // Discard the incoming normal component once, retain tangential speed
 // and ease the steering angle into a shallow rebound along the barrier.
 barrier(dt,at){
   const sign=Math.sign(this.x);
   if(Math.abs(this.x)>10.55){
     this.x=sign*10.55;
     if(!this.wall||this.wall.sign!==sign){
       const normal=Math.max(0,sign*this.dx),along=this.v*Math.cos(this.head+at.yaw+this.slip);
       markGuard(this,sign,normal);
       const strong=normal>=8&&this.v>=95/3.6;
       this.impact=Math.max(this.impact,Math.min(.48,normal*.015));
       this.v=Math.min(this.v,Math.hypot(along*.975,normal*(strong?.14:.068)))
       this.wall={sign,at:this.time,angle:Math.atan2(-sign*Math.max(.15,normal*(strong?.12:.062)),Math.max(2,Math.abs(along)))};
       this.shove=-sign*Math.min(2.6,normal*(strong?.15:.07));
       this.spin=this.slip=0
     }
     this.dx=0
   }
   if(this.wall){
     const w=this.wall;
     if(Math.abs(this.x)<10.22||w.sign!==sign){this.wall=null;this.stuck=false;return}
     if(this.time-w.at<.21||Math.abs(this.x)>=10.54){
       const into=signed(this.head+at.yaw-w.angle);
       if(into*sign>0)this.head=signed(this.head-into*(1-Math.exp(-dt*21)))
     }
     this.stuck=this.v<1&&this.time-w.at>.6
   }else this.stuck=false
 }
 tick(dt,gas,brake,steer,hand=false,nos=false) {
   if(this.finished)return;
   // Keep relative travel below the narrowest car width even at 385 km/h.
   if(dt>1/120){
     const steps=Math.ceil(dt*120);
     for(let i=0;i<steps;i++)this.tick(dt/steps,gas,brake,steer,hand,nos);
     return
   }
   this.time+=dt;
   this.shift=Math.max(0,this.shift-dt);this.impact=Math.max(0,this.impact-3*dt);
   const {tr,top,cfg}=this,at=tr.at(this.s),k=tr.curve(this.s);
   useNitro(this,dt,nos,cfg.tank,!brake&&!hand);
   if(this.boosting)gas=true;
   if(!this.manual){
     if(this.rpm>.975)this.change(1);
     else if(this.gear>1&&this.v<top*ratios[this.gear-1]*.865)this.change(-1)
   }
   const off=Math.abs(this.x)>7.55,zone=gripAt(tr,wrap(this.s,tr.L),this.x);
   const mud=zone==='mud',water=zone==='water',ice=zone==='ice',wet=mud||water||ice;
   let flood=0;
   if(water){
     const [left,right]=poolDepth(tr,wrap(this.s,tr.L),this.x);
     flood=(left+right)*.5*clamp(this.v/44,0,1.3);
     this.spin+=(right-left)*flood*dt*1.52;
     if(this.v>3&&(this.hazard!=='water'||this.time-(this.splash?.at??-10)>.22)){
       this.splash={at:this.time,power:clamp(this.v/56,.12,1.45)*(.55+flood*.58),bias:right-left}
     }
   }
   if(mud&&this.v>3&&(this.hazard!=='mud'||this.time-(this.splash?.at??-10)>.27)){
     const q=tr.patches.find(p=>p.kind==='mud'&&Math.abs(wrap(this.s,tr.L)-p.s)<p.l&&Math.abs(this.x-p.x)<p.w);
     this.splash={at:this.time,power:clamp(this.v/48,.21,1.24),mud:true,bias:q?clamp((q.x-this.x)/q.w,-1,1):0}
   }
   const grip=cfg[6]*tr.grip*(off?.61:ice?.41:mud?.54:water?clamp(.89-.36*flood,.45,.89):1);
   if(zone!==this.hazard&&wet)this.spin+=(this.x>0?1:-1)*Math.min(.64,this.v*.011)*(ice?1.3:1);
   this.hazard=zone;this.hand=hand;
   const draft=this.bots.some(o=>o.s>this.s&&o.s-this.s<22&&Math.abs(o.x-this.x)<1.9);
   const drive=cfg[5]*launchFactor(cfg,this.v)*(1-.65*(this.v/top)**1.55)*(this.gear===1?1:clamp(this.rpm*1.6,.18,1))*(draft?1.22:1)+(this.boosting?cfg.power:0);
   const cap=top*ratios[this.gear]+(this.boosting&&this.gear===8?cfg.power*1.17:0);
   const acceleration=hand?-21:brake?-28*clamp(grip,.48,1.12):gas?(this.shift>0?-.3:this.v<cap?drive:0):-3.8;
   const drag=off?shoulderDrag:mud?.84:water?.11+.31*flood:ice?.08:0;
   this.v=clamp(this.v+dt*(acceleration-drag*this.v),0,this.gear===8?Math.max(cap,this.v-dt*9):cap);
   this.steer+=(steer-this.steer)*Math.min(1,dt*(steer?11:16));
   const yawRate=Math.min(1.74,58*grip/Math.max(1,this.v))*(hand?1.46:1);
   const steerRate=this.steer*yawRate*clamp(this.v/10,.38,1);
   this.spin*=Math.exp(-dt*(wet?1.85:5));
   this.head=signed(this.head+(steerRate+this.spin)*dt);
   const skid=clamp(this.v/62,0,1)*(hand?.58:wet?.34:.068);
   this.slip+=(-skid*this.steer-this.slip)*Math.min(1,dt*(hand?4:6.5)*grip);
   const heading=this.head+at.yaw+this.slip;
   this.shove=(this.shove||0)*Math.exp(-dt*6.8);
   this.dx=this.v*Math.sin(heading)+this.shove;
   this.x+=this.dx*dt;
   this.barrier(dt,at);
   this.s=Math.max(0,this.s+this.v*dt*Math.cos(heading)/(1-clamp(k*this.x,-.32,.32)));
   if(!this.online)this.ai(dt,this.time);
   else this.contacts(dt);
   this.place=1+this.bots.filter(o=>!o.dnf&&(o.finish||o.s>this.s||(o.remote&&!this.host&&o.s===this.s))).length;
   if(this.s>=this.lap*tr.L){
     this.lastLap=this.time-this.lapStart;this.best=Math.min(this.best,this.lastLap);this.lapStart=this.time;
     if(this.lap===this.laps){
       this.finished=true;this.finish=this.time;this.s=this.end;
       this.reward=prizeFor(this.laps,this.place,this.bots.length+1,this.manual,tr.id)
     }else this.lap++
   }
 }
 ai(dt,now) {
   const {tr}=this;
   for(const [i,o] of this.bots.entries()){
     if(o.finish||o.remote)continue;
     const cfg=cars[o.id],pace=o.skill*paceByStage[tr.id],level=Math.floor((tr.id+(i>4?1:0))/3),grip=tr.grip*cfg[6]*(1+.035*level);
     const k=tr.curve(o.s),ahead=tr.curve(o.s+13),entry=tr.curve(o.s+43);
     const surface=gripAt(tr,wrap(o.s,tr.L),o.x);
     // Each driver has a preferred line and braking point. Plan a braking
     // envelope from the next apex so long straights can be taken flat out.
     const [tank,power,launch]=drives[o.id];
     o.nitro??=tank;
     // Skill changes the braking point and line, never the top speed.
     const max=(cfg[4]+level*6)/3.6;
     const nerve=.91+.115*o.bold,stop=(21+5*o.bold)*tr.grip;
     const look=Math.min(245,Math.ceil(o.v*o.v/(2*stop))+25);
     let goal=max+power*1.17;
     for(let d=0;d<look;d+=8){
       const radius=Math.abs(tr.curve(o.s+d));
       if(radius<.0017)continue;
       const corner=Math.sqrt(33*grip/(radius+.00036))*pace*nerve;
       if(corner<goal)goal=Math.min(goal,Math.sqrt(corner*corner+2*stop*Math.max(0,d-6+o.bold*6)))
     }
     if(surface)goal=Math.min(max,goal)*(surface==='mud'?.7:surface==='ice'?.79:.89);
     const bend=clamp((k+ahead)*29,-1,1);
     let line=o.lane*.48+clamp(3.55*bend-2.85*clamp(entry*66,-1,1),-4.1,4.1);
     line+=.36*Math.sin(o.s*.042+i*3)+.21*Math.sin(now*1.58+i*7);
     // Commit to an overtaking side, then hold it until the rear axle clears.
     let lead=null,dist=Infinity;
     for(let j=0;j<=this.bots.length;j++){
       const q=this.bots[j]||this;
       if(q===o||q.finish||q.dnf)continue;
       const gap=wrap(q.s-o.s+tr.L*.5,tr.L)-tr.L*.5,side=q.x-o.x;
       if(gap>0&&gap<dist&&gap<36&&Math.abs(side)<2.57){lead=q;dist=gap}
       if(Math.abs(gap)<5.4&&Math.abs(side)<2.46){
         const sign=Math.sign(side)||(i%2?1:-1);
         if(sign*(q.x-line)<2.46)line=q.x-sign*2.56
       }
     }
     if(lead&&(o.v-lead.v>1.3||dist<16)){
       if(!(now<o.passUntil)){
         let dir=lead.x>o.x?-1:1;
         if(Math.abs(lead.x-o.x)<.38)dir=lead.x>0?-1:1;
         if(Math.abs(lead.x+dir*3.22)>6.4)dir=-dir;
         o.passDir=dir;o.passUntil=now+1.12
       }
       o.passLine=clamp(lead.x+o.passDir*3.22,-6.42,6.42);
       if(dist<8.2&&Math.abs(lead.x-o.x)<2.07)goal=Math.min(goal,Math.max(0,lead.v+(dist-6)*1.65))
     }
     if(now<o.passUntil)line=o.passLine;
     if(now<o.avoidUntil&&o.avoid*(line-this.x)<2.7)line=this.x+o.avoid*2.7;
     // Commit to a burst on a clear exit. A nearby slower car, standing
     // water or a braking zone cuts the burst short, preserving the tank.
     const clear=!surface&&!o.slide&&Math.abs(o.x)<7.1&&Math.abs(k)<.005&&Math.abs(ahead)<.0058&&
       !(lead&&dist<14&&lead.v<o.v+4)&&goal>o.v+(o.boosting?-.15:.7);
     const ready=o.boosting?now<o.burstUntil:now>(o.holdUntil||0)&&o.nitro>tank*(.32+.16*(1-o.bold));
     const fire=clear&&ready&&o.v>10+8*(1-o.bold)&&now>1.3+i*.16;
     if(fire&&!o.boosting)o.burstUntil=now+Math.min(o.nitro,1.14+o.bold*1.38);
     if(!fire&&o.boosting)o.holdUntil=now+2.9+(1-o.bold)*1.6;
     useNitro(o,dt,fire,tank);
     goal=Math.min(goal,max+(o.boosting?power*1.17:0));
     const throttle=cfg[5]*mix(launch,1,clamp((o.v-8)/18,0,1))*(1+.04*level)*(1-.65*(o.v/max)**1.55)*pace+(o.boosting?power:0);
     o.brake=o.v>goal+.68;
     o.v+=clamp(goal-o.v,-(stop+2)*dt,Math.max(0,throttle)*dt);
     // Trail braking or low grip unloads the rear. The nose rotates in,
     // the car slides towards the outside, then the driver countersteers.
     const load=o.v*o.v*Math.abs(k)/Math.max(.4,grip);
     if(!o.slide&&now>(o.recoverAt||0)&&Math.abs(k)>.011&&o.v>16&&
         load>25-3*o.bold&&(o.brake||surface||load>32-o.bold*4)){
       o.slide={at:now,sign:Math.sign(k),duration:.51+.29*o.bold+(surface?.21:0),
         angle:(.135+.15*o.bold+(surface?.084:0))*clamp(load/28,.7,1.22)}
     }
     let yaw=0;
     if(o.slide){
       const f=(now-o.slide.at)/o.slide.duration;
       if(f<1)yaw=o.slide.sign*o.slide.angle*Math.sin(Math.PI*f)**1.3;
       else{o.slide=null;o.recoverAt=now+1.66}
     }
     o.drift=mix(o.drift||0,yaw,1-Math.exp(-dt*17));
     o.shove=(o.shove||0)*Math.exp(-dt*6.8);
     const desired=clamp((clamp(line,-6.52,6.52)-o.x)*2.65,-7.7,7.7)*clamp(o.v/14,0,1);
     o.steering=mix(o.steering??o.dx,desired,1-Math.exp(-dt*7));
     o.dx=o.steering+o.shove-o.drift*o.v*.29;
     o.bodyTurn=mix(o.bodyTurn||0,o.dx,1-Math.exp(-dt*11));
     o.x=clamp(o.x+o.dx*dt,-9.45,9.45);
     if(Math.abs(o.x)>7.55)o.v*=Math.exp(-dt*shoulderDrag);
     o.s+=o.v*dt*Math.cos(o.drift*.81);
   }
   this.contacts(dt);
   for(const o of this.bots)if(!o.finish&&!o.remote&&o.s>=this.end){o.s=this.end;o.finish=now}
 }
 standings(){
   return [this,...this.bots].sort((a,b)=>Number(!!a.dnf)-Number(!!b.dnf)||(a.finish||Infinity)-(b.finish||Infinity)||b.s-a.s||Number(b===this?this.host:!this.host)-Number(a===this?this.host:!this.host))
 }
}

// Cosmetic collision state belongs to this grid only, never to the garage
// or a serialized checkpoint. Use circular distance at the start line.
const gridWear=new WeakMap();
function gridDamage(r){
 let state=gridWear.get(r);
 if(!state)gridWear.set(r,state={marks:[],body:[0,0,0,0]});
 return state
}
function lightDent(r,i,amount){
 const body=gridDamage(r).body;body[i]=Math.max(body[i],amount)
}
function markGuard(r,side,speed){
 if(r.v<95/3.6||speed<8)return;
 const state=gridDamage(r);
 const depth=clamp(.27+(speed-8)*.04,.27,1.58);
 const prior=state.marks.find(a=>a.side===side&&Math.abs(railGap(r.s,a,r.tr.L))<3);
 if(prior){prior.depth=Math.max(prior.depth,depth);prior.time=r.time}
 else state.marks.push({s:r.s,side,depth,time:r.time});
 const i=Math.abs(Math.sin(r.angle))>.62?0:side>0?1:3;
 lightDent(r,i,.026*depth)
}
function railGap(s,m,L){return wrap(s-m.s+L*.5,L)-L*.5}
function updateGuards(r,yaw,inside=false){
 const wear=gridWear.get(r);if(!wear)return;
 const q=r.tr.at(r.s,r.x),sn=Math.sin(yaw),cs=Math.cos(yaw);
 for(let i=wear.marks.length-1;i>=0;i--){
   const a=wear.marks[i],gap=Math.abs(railGap(r.s,a,r.tr.L));
   if(gap<14||r.time-a.time<.38)continue;
   const point=r.tr.at(a.s,11.9*a.side),dx=point.x-q.x,dz=point.z-q.z;
   const forward=dx*sn-dz*cs+10;
   if(gap>320||(!inside||gap>165)&&(forward< -8||Math.abs(dx*cs+dz*sn)>Math.max(0,forward)*1.48+12))wear.marks.splice(i,1)
 }
 return wear
}
function railDepth(r,side,s){
 let offset=0;
 for(const mark of gridWear.get(r)?.marks||[]){
   if(mark.side!==side)continue;
   const d=Math.abs(railGap(s,mark,r.tr.L));
   if(d<8.5)offset=Math.max(offset,mark.depth*(1-(d/8.5)**1.4)**2*Math.min(1,.33+Math.max(0,r.time-mark.time)*6.7))
 }
 return offset
}
