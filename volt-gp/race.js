'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t, tau=Math.PI*2;
const wrap=(x,L)=>(x%L+L)%L;
function randomSource(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const cars=[
 // name, colours, number, km/h, acceleration, grip, credits
 ['VOLT R1','#ef1023','#f8f6ee',7,306,12.4,1,1250],
 ['TIDAL S2','#1056ff','#37edff',24,312,12,1.08,1500],
 ['SOLAR GT','#ffae00','#15182f',16,324,13.3,1.09,1000],
 ['ION X','#0ab99c','#caff22',55,332,14.2,1.13,2200],
 ['NEBULA','#6125cc','#ff51be',89,346,15,1.17,3600],
 ['APEX 01','#ebf2ff','#ff3239',1,358,16,1.22,5400],
 ['BLAZE','#ff5400','#321a27',33],['SHADOW','#171c29','#edff00',98],
 ['Rosso 19','#d61f2a','#114936',19,218,8.6,.89,0,'classic','JCB'],
 ['Lotus 5','#13141c','#e3bf77',5,263,10,.955,600,'lotus','Special'],
 ['Spark E','#191e29','#02e0ef',2,283,11.1,1.015,1100,'spark','Qualcomm'],
 ['Gravity E','#084a7d','#79d9ff',3,294,11.6,1.06,1450,'gravity','ABB'],
 ['Envision','#092343','#6ff520',7,318,13.1,1.1,1950,'env','Envision'],
 ['Williams','#151f80','#f6f7ff',55,332,13.7,1.12,2700,'will','ATLASSIAN'],
 ['Silver 77','#bfccdb','#05e9dd',77,345,14.4,1.15,3600,'silver','PETRONAS'],
 ['Audi R','#20212a','#ff3017',20,354,15,1.18,4550,'audi','Audi Sport'],
 ['Papaya 4','#ff8117','#20232c',4,361,15.6,1.21,5650,'papaya','McLaren'],
 ['Bolide X','#1181cb','#101622',16,385,16.3,1.245,7200,'hyper','BOLIDE']
];
const circuits=[
 {name:'Альпы',country:'Италия',flag:'it',sky:['#1767ae','#a7d7f0','#ffe9c9'],haze:'#c9dfef',sun:'#fff0cd',green:'#638042',points:[[0,0],[0,-142],[35,-242],[155,-270],[258,-217],[355,-218],[419,-180],[400,-108],[263,-54],[232,7],[291,89],[246,181],[86,197],[6,140],[0,76]]},
 {name:'Ривьера',country:'Франция',flag:'fr',sky:['#494590','#ed7882','#ffcf80'],haze:'#ffc2a3',sun:'#ffd099',green:'#8d8955',points:[[0,0],[0,-180],[30,-277],[109,-247],[167,-140],[216,-164],[295,-285],[376,-254],[427,-119],[406,-15],[337,30],[390,144],[338,218],[218,176],[164,84],[86,113],[10,115],[0,73]]},
 {name:'Фудзи',country:'Япония',flag:'jp',sky:['#4a70b9','#d9c8ef','#ffe7e0'],haze:'#e1d9f6',sun:'#ffe2dd',green:'#687750',points:[[0,0],[0,-155],[-59,-238],[-20,-309],[93,-328],[190,-256],[253,-269],[366,-358],[488,-337],[509,-275],[435,-190],[344,-109],[388,30],[326,101],[227,58],[215,-40],[161,-76],[118,46],[67,164],[9,159],[0,87]]},
 {name:'Хайленд',country:'Британия',flag:'gb',sky:['#526477','#97a8af','#c8d3d4'],haze:'#bdcacc',sun:'#dcdee1',green:'#63724c',points:[[0,0],[0,-196],[61,-256],[151,-227],[197,-135],[255,-97],[308,-177],[405,-255],[486,-238],[529,-131],[471,-54],[306,24],[249,148],[169,147],[86,69],[17,115],[0,73]]},
 {name:'Сахир',country:'Бахрейн',flag:'bh',sky:['#655687','#e37d55','#ffdc99'],haze:'#ffca90',sun:'#ffb780',green:'#c39768',points:[[0,0],[0,-354],[39,-421],[202,-423],[261,-351],[240,-254],[121,-109],[129,-43],[233,-35],[383,-245],[473,-273],[514,-196],[502,117],[441,154],[79,154],[5,106],[0,69]]},
 {name:'Арденны',country:'Бельгия',flag:'be',sky:['#223853','#435872','#acbfd0'],haze:'#a8b7c5',sun:'#adbcca',green:'#425b3b',points:[[0,0],[0,-128],[-79,-236],[-61,-325],[15,-326],[127,-178],[211,-136],[301,-176],[341,-309],[433,-350],[502,-239],[422,-135],[433,-28],[359,41],[269,18],[174,94],[221,202],[158,262],[61,247],[1,156],[0,81]]},
 {name:'Неон',country:'Сингапур',flag:'sg',sky:['#04091f','#20194b','#9e5284'],haze:'#453867',sun:'#b4b1ff',green:'#42445a',points:[[0,0],[0,-210],[53,-260],[301,-260],[376,-206],[322,-142],[179,-137],[137,-84],[177,-35],[403,-35],[469,28],[472,165],[405,222],[275,189],[149,205],[7,111],[0,59]]},
 {name:'Бореал',country:'Финляндия',flag:'fi',sky:['#253761','#7395ad','#b4d7e8'],haze:'#c7dce9',sun:'#d3e6ff',green:'#b4c6ce',points:[[0,0],[0,-208],[48,-273],[191,-262],[290,-389],[411,-398],[467,-328],[425,-249],[310,-209],[268,-144],[340,-73],[487,-41],[569,57],[523,145],[380,157],[249,98],[127,140],[13,157],[0,87]]}
];
// Weather, foliage, daylight, atmospheric extinction, precipitation, surface grip.
const climates=[
 ['Ясно',0,1,.005,0,1],['Закат',1,.84,.006,0,1],['Облачно',2,.87,.008,0,.98],
 ['Густой туман',0,.66,.033,0,.88],['Пыльная мгла',1,.78,.012,0,.93],
 ['Ливень',0,.58,.016,1,.8],['Ночной дождь',1,.35,.011,.64,.86],['Снег и туман',0,.68,.025,-1,.74]
];
const selectable=cars.map((_,i)=>i).filter(i=>i!==6&&i!==7);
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
function burning(o,t){return o.hitAt!=null&&t>=o.hitAt&&t-o.hitAt<2.6}
// Arc length sampling keeps speed and wheel travel independent of the spline knots.
for(const tr of circuits){
 const spline=new THREE.CatmullRomCurve3(tr.points.map(([x,z])=>new THREE.Vector3(x,0,z)),true);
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
 const num=[0,0,3,7,5,12,10,9][tr.id];
 for(let i=0;i<num;i++){
   const kind=tr.id===7?'ice':tr.id===4||(!precip&&i%2===0)||tr.id===5&&i%4===0?'mud':'water';
   tr.patches.push({kind,s:95+(i+.16+rand()*.65)*(L-175)/num,x:(rand()-.5)*9.4,w:1.55+rand()*1.7,l:5+rand()*10});
 }
 tr.curve=s=>ps[Math.floor(wrap(s,L)*n/L)].k;
 tr.limit=(s,grip=1)=>Math.min(102,Math.sqrt(33*grip/(Math.abs(tr.curve(s))+.00036)));
 const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z);
 tr.minX=Math.min(...xs);tr.minZ=Math.min(...zs);tr.w=Math.max(...xs)-tr.minX;tr.h=Math.max(...zs)-tr.minZ;
}
const ratios=[0,.263,.402,.53,.648,.75,.848,.935,1];
class Race {
 constructor(track,car,manual,laps=2,remote=null,host=true) {
   this.tr=circuits[track];this.cfg=cars[car];this.manual=manual;this.laps=laps;this.id=car;
   this.top=this.cfg[4]/3.6;
   Object.assign(this,{s:0,x:remote&&!host?-2.5:2.5,v:0,dx:0,gear:1,time:0,lap:1,lapStart:0,lastLap:0,best:Infinity,place:remote?1:8,shift:0,impact:0,steer:0,finished:false,head:-this.tr.at(0).yaw,slip:0,spin:0,stuck:false,hand:false,hazard:'',lights:false,fogs:false,online:!!remote,host});
   const lineup=selectable.filter(i=>i!==car).sort((a,b)=>Math.abs(cars[a][4]-this.cfg[4])-Math.abs(cars[b][4]-this.cfg[4]));
   this.bots=remote?[{...remote,s:0,x:-this.x,v:0,dx:0,remote:true,angle:0}]:
    Array.from({length:7},(_,i)=>({id:lineup[i],name:pilots[i],x:i%2?2.5:-2.5,lane:i%2?2.5:-2.5,s:7*(i+1),v:0,skill:.64+.044*i,dx:0}));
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
   this.head=-this.tr.at(this.s).yaw;this.impact=.22
 }
 // No steering from the spline. Integrate heading in world space, then
 // project the velocity onto the tangent and normal of the road.
 // Require a fast approach and a hard longitudinal impact, never a pass,
 // a side brush or contact with a guard rail. Velocities are metres/second.
 hardHit(o,diff,side){
   if(this.finished||o.finish||o.dnf||diff<2.9||diff>4.35||Math.abs(side)>1.65||
      this.v<170/3.6||this.time-(this.hitAt??-10)<4.5||burning(o,this.time))return false;
   const close=this.v*Math.cos(this.angle)-o.v*Math.cos(o.angle||0);
   if(close<85/3.6)return false;
   this.hitAt=this.time;this.impact=1;this.v*=.08;this.gear=1;this.spin=0;
   if(!o.remote){o.hitAt=this.time;o.v*=.16}
   return true
 }
 tick(dt,gas,brake,steer,hand=false) {
   if(this.finished)return;
   this.time+=dt;
   this.shift=Math.max(0,this.shift-dt);this.impact=Math.max(0,this.impact-3*dt);
   const {tr,top,cfg}=this,at=tr.at(this.s),k=tr.curve(this.s);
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
   const grip=cfg[6]*tr.grip*(off?.61:ice?.41:mud?.54:water?clamp(.89-.36*flood,.45,.89):1);
   if(zone!==this.hazard&&wet)this.spin+=(this.x>0?1:-1)*Math.min(.64,this.v*.011)*(ice?1.3:1);
   this.hazard=zone;this.hand=hand;
   const draft=this.bots.some(o=>o.s>this.s&&o.s-this.s<22&&Math.abs(o.x-this.x)<1.9);
   const drive=cfg[5]*(1-.65*(this.v/top)**1.55)*(this.gear===1?1:clamp(this.rpm*1.6,.18,1))*(draft?1.22:1);
   const cap=top*ratios[this.gear];
   const acceleration=hand?-21:brake?-28*clamp(grip,.48,1.12):gas?(this.shift>0?-.3:this.v<cap?drive:0):-3.8;
   const drag=off?.62:mud?.84:water?.11+.31*flood:ice?.08:0;
   this.v=clamp(this.v+dt*(acceleration-drag*this.v),0,cap);
   if(burning(this,this.time))this.v=Math.max(0,this.v-40*dt);
   this.steer+=(steer-this.steer)*Math.min(1,dt*(steer?11:16));
   const yawRate=Math.min(1.74,58*grip/Math.max(1,this.v))*(hand?1.46:1);
   const steerRate=this.steer*yawRate*clamp(this.v/10,.38,1);
   this.spin*=Math.exp(-dt*(wet?1.85:5));
   this.head=signed(this.head+(steerRate+this.spin)*dt);
   const skid=clamp(this.v/62,0,1)*(hand?.58:wet?.34:.068);
   this.slip+=(-skid*this.steer-this.slip)*Math.min(1,dt*(hand?4:6.5)*grip);
   const heading=this.head+at.yaw+this.slip;
   this.dx=this.v*Math.sin(heading);
   this.x+=this.dx*dt;
   if(Math.abs(this.x)>10.55){
     this.x=Math.sign(this.x)*10.54;
     if(!this.stuck){this.impact=1;this.v*=.16}
     this.stuck=true;this.v=Math.max(0,this.v-30*dt);this.dx=0
   }else if(Math.abs(this.x)<10.3)this.stuck=false;
   this.s=Math.max(0,this.s+this.v*dt*Math.cos(heading)/(1-clamp(k*this.x,-.32,.32)));
   if(!this.online)this.ai(dt,this.time);
   else for(const o of this.bots)if(o.stamp)this.hardHit(o,raceGap(o,this),this.x-o.x);
   this.place=1+this.bots.filter(o=>!o.dnf&&(o.finish||o.s>this.s||(o.remote&&!this.host&&o.s===this.s))).length;
   if(this.s>=this.lap*tr.L){
     this.lastLap=this.time-this.lapStart;this.best=Math.min(this.best,this.lastLap);this.lapStart=this.time;
     if(this.lap===this.laps){
       this.finished=true;this.finish=this.time;this.s=this.end;
       this.reward=450+100*(this.bots.length+1-this.place)+(this.place===1?200:0)+(this.manual?150:0)+180*(this.laps-2)
     }else this.lap++
   }
 }
 ai(dt,now) {
   const {tr}=this;
   for(const [i,o] of this.bots.entries()){
     if(o.finish||o.remote)continue;
     if(burning(o,now)){o.v=Math.max(0,o.v-30*dt);o.s+=o.v*dt;continue}
     const skill=o.skill*Math.sqrt(tr.grip);
     let goal=Math.min(cars[o.id][4]/3.6,this.top*1.04)*skill;
     for(let d=0;d<85;d+=14)goal=Math.min(goal,Math.sqrt((8+tr.limit(o.s+d,.99)*.77)**2*skill**2+32*d));
     let line=o.lane+1.15*Math.sin(o.s*.013+i*5)+clamp(tr.curve(o.s+26)*130,-2.5,2.5);
     for(const q of [...this.bots,this]){
       const gap=q.s-o.s;
       if(q===o||q.finish||gap<0||gap>23||Math.abs(q.x-o.x)>2.35)continue;
       line=clamp(q.x+(q.x>o.x? -3.2:3.2),-6.1,6.1);
       if(gap<8&&Math.abs(q.x-o.x)<2.05)goal=Math.min(goal,q.v*.9);
     }
     o.dx+=(clamp((line-o.x)*2.1,-5,5)-o.dx)*dt*6;
     o.x=clamp(o.x+o.dx*dt,-6.2,6.2);
     if(gripAt(tr,wrap(o.s,tr.L),o.x))goal*=.74;
     o.v+=clamp(goal-o.v,-23*dt,(Math.min(cars[o.id][5],this.cfg[5])-4*o.v/90)*o.skill*dt);
     o.s+=o.v*dt;
     if(o.s>=this.end){o.s=this.end;o.finish=now;continue}
     const diff=wrap(o.s-this.s+tr.L/2,tr.L)-tr.L/2,side=this.x-o.x;
     if(!this.finished&&Math.abs(diff)<4.35&&Math.abs(side)<1.95){
       if(this.hardHit(o,diff,side)){this.s=Math.max(0,this.s-(4.36-diff));continue}
       if(diff>=3.8&&this.v>o.v){
         this.v=o.v*.94;this.s=Math.max(0,this.s-(4.36-diff));this.impact=.85;
       }else if(diff<=-3.8&&o.v>this.v){o.v=this.v*.94;o.s-=4.36+diff}
       else{
         const sign=side>=0?1:-1;this.x=clamp(o.x+sign*1.96,-10.54,10.54);
         o.x-=sign*.14;this.v*=.988;this.impact=.38;
       }
     }
   }
 }
 standings(){
   return [this,...this.bots].sort((a,b)=>Number(!!a.dnf)-Number(!!b.dnf)||(a.finish||Infinity)-(b.finish||Infinity)||b.s-a.s||Number(b===this?this.host:!this.host)-Number(a===this?this.host:!this.host))
 }
}
