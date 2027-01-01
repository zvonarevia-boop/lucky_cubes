'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t, tau=Math.PI*2;
const wrap=(x,L)=>(x%L+L)%L;
function randomSource(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const cars=[
 // name, colours, number, km/h, acceleration, grip, credits
 ['VOLT R1','#ef1023','#f8f6ee',7,306,12.4,1,0],
 ['TIDAL S2','#1056ff','#37edff',24,312,12,1.08,0],
 ['SOLAR GT','#ffae00','#15182f',16,324,13.3,1.09,1000],
 ['ION X','#0ab99c','#caff22',55,332,14.2,1.13,2200],
 ['NEBULA','#6125cc','#ff51be',89,346,15,1.17,3600],
 ['APEX 01','#ebf2ff','#ff3239',1,358,16,1.22,5400],
 ['BLAZE','#ff5400','#321a27',33],['SHADOW','#171c29','#edff00',98]
];
const circuits=[
 {name:'Альпы',country:'Италия',flag:'it',sky:['#1767ae','#a7d7f0','#ffe9c9'],haze:'#c9dfef',sun:'#fff0cd',green:'#638042',points:[[0,0],[0,-142],[35,-242],[155,-270],[258,-217],[355,-218],[419,-180],[400,-108],[263,-54],[232,7],[291,89],[246,181],[86,197],[6,140],[0,76]]},
 {name:'Ривьера',country:'Франция',flag:'fr',sky:['#494590','#ed7882','#ffcf80'],haze:'#ffc2a3',sun:'#ffd099',green:'#8d8955',points:[[0,0],[0,-180],[30,-277],[109,-247],[167,-140],[216,-164],[295,-285],[376,-254],[427,-119],[406,-15],[337,30],[390,144],[338,218],[218,176],[164,84],[86,113],[10,115],[0,73]]},
 {name:'Фудзи',country:'Япония',flag:'jp',sky:['#4a70b9','#d9c8ef','#ffe7e0'],haze:'#e1d9f6',sun:'#ffe2dd',green:'#687750',points:[[0,0],[0,-155],[-59,-238],[-20,-309],[93,-328],[190,-256],[253,-269],[366,-358],[488,-337],[509,-275],[435,-190],[344,-109],[388,30],[326,101],[227,58],[215,-40],[161,-76],[118,46],[67,164],[9,159],[0,87]]}
];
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
 tr.curve=s=>ps[Math.floor(wrap(s,L)*n/L)].k;
 tr.limit=(s,grip=1)=>Math.min(102,Math.sqrt(33*grip/(Math.abs(tr.curve(s))+.00036)));
 const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z);
 tr.minX=Math.min(...xs);tr.minZ=Math.min(...zs);tr.w=Math.max(...xs)-tr.minX;tr.h=Math.max(...zs)-tr.minZ;
}
const ratios=[0,.263,.402,.53,.648,.75,.848,.935,1], laps=2;
class Race {
 constructor(track,car,manual) {
   this.tr=circuits[track];this.cfg=cars[car];this.manual=manual;
   this.top=this.cfg[4]/3.6;
   Object.assign(this,{s:0,x:2.5,v:0,dx:0,gear:1,time:0,lap:1,lapStart:0,lastLap:0,best:Infinity,place:8,shift:0,impact:0,steer:0,finished:false});
   this.bots=Array.from({length:7},(_,i)=>({id:(i+car+1)%8,x:i%2?2.5:-2.5,lane:i%2?2.5:-2.5,s:7*(i+1),v:0,skill:.75+.035*i,dx:0}));
 }
 change(dir){
   const g=this.gear+dir;
   if(g>=1&&g<=8&&this.shift<.06&&this.v<=this.top*ratios[g]*1.07){this.gear=g;this.shift=.115}
 }
 get rpm(){return clamp(this.v/(this.top*ratios[this.gear]),.17,1)}
 tick(dt,gas,brake,steer){
   if(this.finished)return;
   this.time+=dt;
   this.shift=Math.max(0,this.shift-dt);this.impact=Math.max(0,this.impact-3*dt);
   const {tr,top,cfg}=this, k=tr.curve(this.s);
   if(!this.manual){
     if(this.rpm>.975)this.change(1);
     else if(this.gear>1&&this.v<top*ratios[this.gear-1]*.865)this.change(-1)
   }
   const off=Math.abs(this.x)>7.55,limit=tr.limit(this.s,cfg[6]);
   const excess=Math.max(0,this.v/limit-1);
   const draft=this.bots.some(o=>o.s>this.s&&o.s-this.s<22&&Math.abs(o.x-this.x)<1.9);
   const drive=cfg[5]*(1-.65*(this.v/top)**1.55)*(this.gear===1?1:clamp(this.rpm*1.6,.18,1))*(draft?1.22:1);
   const cap=top*ratios[this.gear];
   const acceleration=brake?-28:gas?(this.shift>0?-.3:this.v<cap?drive:0):-3.8;
   this.v=clamp(this.v+dt*(acceleration-(off?this.v*.63:0)-Math.min(22,excess*14)),0,cap);
   this.steer+=(steer-this.steer)*Math.min(1,dt*11);
   const slide=clamp(k*this.v*this.v*.068*(1+excess*2),-12,12);
   this.dx+=((this.steer*(7.6+this.v*.064)-slide-(steer?0:this.x*(off?1.72:.105)))*Math.min(1,this.v/12)-this.dx)*Math.min(1,dt*8);
   this.x+=this.dx*dt;
   if(Math.abs(this.x)>10.55){this.x=Math.sign(this.x)*10.4;this.v*=.72;this.dx*=-.2;this.impact=1}
   this.s+=this.v*dt/(1-clamp(k*this.x,-.16,.16));
   for(const [i,o] of this.bots.entries()){
     let goal=89*o.skill;
     for(let d=0;d<116;d+=14)goal=Math.min(goal,Math.sqrt((33+tr.limit(o.s+d,1.12)*.77)**2*o.skill**2+60*d));
     let line=o.lane+1.15*Math.sin(o.s*.013+i*5)+clamp(tr.curve(o.s+26)*130,-2.5,2.5);
     for(const q of [...this.bots,this]){
       const gap=q.s-o.s;
       if(q===o||gap<0||gap>23||Math.abs(q.x-o.x)>2.35)continue;
       line=clamp(q.x+(q.x>o.x? -3.2:3.2),-6.1,6.1);
       if(gap<8&&Math.abs(q.x-o.x)<2.05)goal=Math.min(goal,q.v*.9);
     }
     o.dx+=(clamp((line-o.x)*2.1,-5,5)-o.dx)*dt*6;
     o.x=clamp(o.x+o.dx*dt,-6.2,6.2);
     o.v+=clamp(goal-o.v,-23*dt,(12.2-6*o.v/90)*o.skill*dt);
     o.s+=o.v*dt;
     const diff=wrap(o.s-this.s+tr.L/2,tr.L)-tr.L/2,side=this.x-o.x;
     if(Math.abs(diff)<4.68&&Math.abs(side)<2.02){
       if(diff>=4.1&&this.v>o.v){
         this.v=o.v*.94;this.s-=4.69-diff;this.impact=.85;
       }else if(diff<=-4.1&&o.v>this.v){o.v=this.v*.94;o.s-=4.69+diff}
       else {
         const sign=side>=0?1:-1;this.x=clamp(o.x+sign*2.03,-10.54,10.54);
         this.dx=sign*2.5;o.x-=sign*.14;this.v*=.988;this.impact=.38;
       }
     }
   }
   this.place=1+this.bots.filter(o=>o.s>this.s).length;
   if(this.s>=this.lap*tr.L){
     this.lastLap=this.time-this.lapStart;this.best=Math.min(this.best,this.lastLap);this.lapStart=this.time;
     if(this.lap===laps){this.finished=true;this.reward=450+100*(8-this.place)+(this.place===1?200:0)+(this.manual?150:0)}
     else this.lap++;
   }
 }
}
