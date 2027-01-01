'use strict';
// Exploded hardware is shown on its own turntable. The same projector and
// metal lighting as the car preview work without a second WebGL context.
function engineType(id){
 return id===8?'I6':id===9?'V8':id<=12?'E‑Drive':id===17?'W16':'V6'
}
function enginePortrait(id,level,angle=.69,width=920){
 const root=new T.Group(),electric=id>=10&&id<=12,inline=id===8;
 const material=(color,metalness=.7,roughness=.28)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const steel=material('#8492a1'),iron=material('#444d5a'),black=material('#131c27',.42,.34),
   rubber=material('#10151c',.06,.68),chrome=material('#d8e1eb',.96,.14),copper=material('#cb6c2d'),
   gold=material('#ffbc4c',.66,.25),accent=material(['#647185','#dd2034','#0088c5','#e32436'][level],.46,.21),
   band=level===3?gold:level>0?accent:steel;
 const point=a=>new T.Vector3(...a);
 function add(geo,m,x=0,y=0,z=0,roll=0){
   const part=new T.Mesh(geo,m);part.position.set(x,y,z);part.rotation.z=roll;root.add(part);return part
 }
 function box(m,x,y,z,w,h,d,r=0){return add(new T.BoxGeometry(w,h,d),m,x,y,z,r)}
 function shaft(m,x,y,z,r,l){
   return add(new T.CylinderGeometry(r,r,l,32).rotateX(Math.PI/2),m,x,y,z)
 }
 function tube(m,pts,r){
   const path=new T.CatmullRomCurve3(pts.map(point));
   add(new T.TubeGeometry(path,Math.max(14,pts.length*5),r,10,false),m)
 }
 function ring(m,x,y,z,r,d){
   add(new T.TorusGeometry(r,d,10,36),m,x,y,z)
 }
 function flange(x,y,z,r){
   shaft(black,x,y,z,r,.067);shaft(steel,x,y,z+.046,r*.91,.035);
   shaft(black,x,y,z+.07,r*.74,.02);
   shaft(band,x,y,z+.096,r*.42,.071);shaft(chrome,x,y,z+.14,r*.19,.034);
   for(let j=0;j<6;j++){
     const a=tau*j/6;
     shaft(chrome,x+r*.59*Math.cos(a),y+r*.59*Math.sin(a),z+.083,.013,.024)
   }
 }
 const sides=[-1,1],n=id===17?8:id===9?4:inline?6:3;
 // Ribbed cast block and sump, with individual fasteners and power leads.
 box(black,0,.089,0,.84,.178,1.42);box(iron,0,.235,0,1.02,.148,1.597);
 box(steel,0,.519,0,.912,.49,1.52);
 for(const d of sides){
   for(let i=0;i<8;i++){
     box(iron,d*.463,.476,i*.195-.694,.036,.404,.119);
     box(chrome,d*.485,.405,i*.195-.694,.024,.044,.044);
   }
   for(let i=0;i<4;i++)box(steel,d*.503,.185+i*.044,0,.061,.023,1.57);
   tube(copper,[[.5*d,.224,.71],[.559*d,.228,.2],[.54*d,.307,-.44],[.39*d,.345,-.8]],.022)
 }
 if(electric){
   shaft(iron,0,.736,0,.51,1.62);shaft(copper,0,.736,0,.525,1.275);
   for(let i=0;i<18;i++)shaft(i%5===0?band:steel,0,.736,i*.085-.73,.541,.04);
   for(let i=0;i<24;i++){
     const a=i*tau/24;
     box(copper,.377*Math.sin(a),.736+.377*Math.cos(a),.816,.073,.165,.118,-a)
   }
   ring(steel,0,.736,.831,.489,.048);flange(0,.736,.877,.282);
   box(black,0,1.255,0,1.042,.228,1.23);
   for(let i=0;i<9;i++)box(accent,0,1.37,.52-i*.13,1.058,.061,.093);
   for(const d of sides){
     box(iron,d*.636,.668,0,.18,.68,1.314);
     for(let j=0;j<3;j++){
       const z=.41-.235*j;
       tube(j===1?black:copper,[[d*.35,1.32,z],[d*.63,1.23,z],[d*.8,1.09,z],[d*.733,.751,z]],.049)
     }
     if(level){box(accent,d*.78,.663,0,.096,.622,1.354);for(let j=0;j<10;j++)box(chrome,d*.835,.655,.531-.119*j,.031,.475,.041)}
   }
 }else{
   for(const d of sides){
     const roll=inline?0:-d*.52,x=inline?.184:.439;
     box(iron,d*x,.773,0,inline?.343:.49,.537,1.62,roll);
     box(black,d*x,.992,0,inline?.35:.528,.082,1.695,roll);
     box(accent,d*x,1.069,0,inline?.348:.516,.215,1.648,roll);
     for(let j=-1;j<2;j++)box(level?chrome:steel,d*x+j*.062,1.189+j*.062*roll,0,.024,.018,1.42,roll);
     for(let i=0;i<n;i++){
       const z=(i+.5)*1.48/n-.74;
       const port=d*(inline?.329:.62),outer=d*(inline?.536:.83);
       add(new T.CylinderGeometry(.025,.025,.038,6),chrome,d*(x+.112),1.147,z,roll);
       tube(level===3?gold:level>0?chrome:steel,[[port,.91,z],[outer,.892,z],[outer+d*.086,.671,z+.06],[outer+d*.063,.462,z+.141],[outer,.373,z+.17]],.061);
       tube(black,[[d*x,1.175,z],[d*x,1.26,z],[d*.158,1.31,z*.63],[d*.086,1.19,-.465]],.013)
     }
     shaft(iron,d*(inline?.555:.842),.37,0,.107,1.778);
     if(level){
       tube(accent,[[d*.502,.293,.693],[d*.688,.36,.78],[d*.684,.765,.813],[d*x,.953,.826]],.037);
       for(let j=0;j<6;j++)box(band,d*.49,.549,.61-.235*j,.067,.112,.12);
     }
   }
   if(level<2){
     const banks=inline?[0]:sides;
     for(const side of banks)for(let i=0;i<n;i++){
       const z=(i+.5)*1.48/n-.74,x=side*.128;
       add(new T.CylinderGeometry(.079,.047,.234,20),steel,x,1.308,z);
       add(new T.CylinderGeometry(.075,.075,.009,18),black,x,1.425,z);
       add(new T.TorusGeometry(.081,.012,6,24).rotateX(Math.PI/2),level?gold:chrome,x,1.432,z)
     }
   }
   box(black,0,.564,.78,.642,.69,.14);
   for(const [x,y,r] of [[0,.354,.217],[-.273,.82,.127],[.273,.82,.127],[0,.719,.099]])flange(x,y,.887,r);
   for(const d of sides){
     tube(rubber,[[.188*d,.249,.922],[.298*d,.489,.922],[.382*d,.747,.922],[.374*d,.881,.922]],.027);
     ring(chrome,d*.273,.82,.923,.127,.013)
   }
   tube(rubber,[[-.275,.95,.92],[0,.958,.92],[.275,.95,.92]],.022)
 }
 if(level>=2){
   const y=electric?1.54:1.381;
   box(black,0,y,0,.522,.22,1.449);box(accent,0,y+.116,0,.56,.052,1.492);
   for(let i=0;i<5;i++)box(chrome,(i-2)*.079,y+.155,0,.033,.032,1.14);
   for(const d of sides){
     const z=electric?-.34:.508;
     tube(level===3?gold:chrome,[[0,y,z],[d*.457,y+.045,z],[d*.851,y-.055,z],[d*.983,.996,z],[d*.919,.733,z+.13]],.091);
     for(const j of [0,1])shaft(chrome,d*.913,.671,z+.092+j*.058,.114,.028);
     box(black,d*.931,.628,z,.29,.184,.441)
   }
 }
 if(level===3)for(const d of sides){
   const x=d*(electric?.823:.936),y=electric?.651:.719;
   if(electric){
     box(black,x,y,.39,.362,.851,1.122);
     for(let j=0;j<9;j++)box(band,x,y-.332+j*.083,.378,.398,.048,1.184);
   }else{
     shaft(iron,x,y,.899,.233,.317);
     ring(chrome,x,y,1.012,.195,.093);
     tube(steel,[[x,y-.16,1.064],[x+.218*d,y-.091,1.032],[x+.252*d,y+.143,.96],[x,y+.226,.77]],.08);
   }
   shaft(black,x,y,1.04,.138,.145);ring(band,x,y,1.106,.151,.02);
   for(let i=0;i<11;i++){
     const a=tau*i/11;
     box(steel,x+.084*Math.cos(a),y+.084*Math.sin(a),1.119,.116,.018,.036,a+.31)
   }
   shaft(chrome,x,y,1.121,.037,.071)
 }
 const cam=new T.PerspectiveCamera(33,1,.05,30);
 cam.position.set(Math.sin(angle)*5.7,3.713,Math.cos(angle)*5.7);cam.lookAt(0,.78,0);
 return rasterModel(root,cam,width)
}

// Cache only a few recent views. Render them off the main thread if possible.
const motorViews=new Map();
let engineJob=0,engineWorker;
function showPowerUnit(id,level,side){
 const key=[id,level,side].join('.'),request=++engineJob,screen=$('unitView');
 const draw=pic=>{
   if(request!==engineJob||dialog!=='motor'){pic.close?.();return}
   motorViews.set(key,pic);
   if(motorViews.size>5){
     const first=motorViews.keys().next().value;
     motorViews.get(first).close?.();motorViews.delete(first)
   }
   const ctx=screen.getContext('2d'),scale=Math.min(screen.width/pic.width,screen.height/pic.height);
   ctx.clearRect(0,0,screen.width,screen.height);
   ctx.drawImage(pic,(screen.width-pic.width*scale)*.5,(screen.height-pic.height*scale)*.5,pic.width*scale,pic.height*scale);
   screen.classList.add('unitIn');$('unitLoading').hidden=true
 };
 if(motorViews.has(key)){draw(motorViews.get(key));return}
 const angle=.69+side*tau/8;
 const local=()=>{if(request===engineJob&&dialog==='motor')draw(enginePortrait(id,level,angle,842))};
 try{
   if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined'){local();return}
   engineWorker??=new Worker('paint-worker.js?v=15');
   const worker=engineWorker;
   worker.onmessage=({data})=>{
     if(data.request===request)draw(data.bitmap);else data.bitmap.close()
   };
   worker.onerror=()=>{worker.terminate();engineWorker=null;local()};
   worker.postMessage({motor:true,id,level,angle,width:842,request})
 }catch{local()}
}
function motorShop(id,preview=false,side=0,installed=false){
 const p=partsFor(id),level=p.motor||0,next=Math.min(3,level+1);
 const stage=preview?next:level,fee=components.motor[2][level]||0;
 const electric=id>=10&&id<=12;
 const names=electric?['Серийный привод','Силовой контроллер','Жидкостный контур','Двойное охлаждение']:
   ['Серийный мотор','Спортивный впуск','Гоночный коллектор','Двойной турбонаддув'];
 const stats=n=>{
   const tune={...p,motor:n};
   return [tuned(id,tune)[4]+' км/ч',sprintTime(id,tune).toFixed(2).replace('.',',')+' с']
 };
 const before=stats(level),after=stats(next);
 const summary=before.map((v,i)=>'<div><small>'+['Макс. скорость','0–100 км/ч'][i]+'</small><b>'+v+'</b>'+(fee?'<span> → '+after[i]+'</span>':'')+'</div>').join('');
 const panel='<div class="motorBox"><div class="unitHeader"><b>'+cars[id][0]+' / '+engineType(id)+'</b><span>'+coin+price(profile.credits)+'</span></div>'+
 '<div class="turntable"><div id="unitLoading">Загрузка модели…</div><canvas id="unitView" width="1000" height="864" aria-label="Двигатель · '+names[stage]+'"></canvas>'+
 '<button id="rotateL" aria-label="Повернуть двигатель влево">‹</button><button id="rotateR" aria-label="Повернуть двигатель вправо">›</button></div>'+
 '<div class="unitLabel"><strong>'+names[stage]+'</strong><span>Ур. '+stage+' / 3</span></div>'+
 (fee?'<div class="compare"><button id="before" aria-pressed="'+!preview+'">Установлен</button><button id="after" aria-pressed="'+preview+'">После улучшения</button></div>':'')+
 '<div class="unitStats">'+summary+'</div>'+
 '<div class="unitNote" aria-live="polite">'+(installed?'Установлено · уровень '+level+' из 3':!fee?'Мотор улучшен до максимума':profile.credits<fee?'Не хватает '+price(fee-profile.credits)+' кредитов':'Следующий уровень · +7 км/ч и +5,2% к разгону')+'</div>'+
 '<div class="unitBtns"><button id="unitBack">В гараж</button><button id="upgrade" class="primary" '+(!fee||profile.credits<fee?'disabled':'')+'>'+(fee?'Улучшить '+coin+price(fee):'Максимум')+'</button></div></div>';
 openDialog('motor','Двигатель',panel,[]);
 $('unitBack').onclick=closeDialog;
 $('rotateL').onclick=()=>motorShop(id,preview,wrap(side-1,8));
 $('rotateR').onclick=()=>motorShop(id,preview,wrap(side+1,8));
 if(fee){
   $('before').onclick=()=>motorShop(id,false,side);
   $('after').onclick=()=>motorShop(id,true,side);
   $('upgrade').onclick=()=>{
     if(dialog!=='motor'||(partsFor(id).motor||0)!==level||profile.credits<fee)return;
     $('upgrade').disabled=true;
     if(install(id,'motor'))motorShop(id,false,side,true)
   }
 }
 showPowerUnit(id,stage,side)
}
