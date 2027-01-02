'use strict';
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)],icon=(s,cl='')=>'<svg class="'+cl+'"><use href="#'+s+'"/></svg>';
const coin='<i class="coin"></i>',price=n=>n.toLocaleString('ru-RU'),key=globalThis.portEdition?'voltgp.store.v1':'voltgp.save.v1';
function fmt(s){let ms=Math.floor(s*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
const defaults={gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',hand:'Space',nitro:'ShiftLeft',down:'KeyQ',up:'KeyE',lights:'KeyL',fogs:'KeyF',reset:'KeyR',cam:'KeyC',wiper:'KeyV',atlas:'KeyM',pause:'Escape'};
const labels={gas:'Газ',brake:'Тормоз',left:'Налево',right:'Направо',hand:'Ручник',nitro:'Нитро',down:'Передача −',up:'Передача +',lights:'Фары',fogs:'Туманки',reset:'На трассу',cam:'Камера',wiper:'Дворники',atlas:'Карта мира',pause:'Пауза'};
const limits=[0,24,30,40,45,60,75,90,100,120,144,165,240];
const profile={parts:{},wins:0,unlocked:0,fps:0,track:0,car:8,credits:0,own:[],fresh12:true,records:[],manual:false,audio:true,high:false,laps:2,keys:{...defaults},nick:''};
const resumeKey=globalThis.portEdition?'voltgp.store.solo.v3':'voltgp.solo.v3';
// The free starting car is always available, never recorded as a purchase.
const availableCars=()=>[8,...profile.own];
const garageCars=()=>[...availableCars(),...profile.streetOwned];
const tourCar=()=>garageCars().includes(profile.tourId)?profile.tourId:profile.car;
// A local pre-city snapshot is taken before migrations or autosave. Never sent to a peer.
function snapshot19(){
 try{
   const name=key+'.beforeCity19',raw=localStorage.getItem(key);
   if(!raw||localStorage.getItem(name)||JSON.parse(raw).cityVersion)return;
   const archive=JSON.stringify({profile:raw,solo:localStorage.getItem(resumeKey)});
   try{localStorage.setItem(name,archive)}
   catch{
     const req=indexedDB.open('voltgp-backups',1);
     req.onupgradeneeded=()=>req.result.createObjectStore('v19');
     req.onsuccess=()=>{const db=req.result;db.transaction('v19','readwrite').objectStore('v19').add(archive,name);db.close()}
   }
 }catch{}
}
snapshot19();
let resumeData=null;
try{
 const old=JSON.parse(localStorage.getItem(key));
 if(old){
   Object.assign(profile,old);
   if(!limits.includes(profile.fps))profile.fps=0
 }
 if(!old?.fresh12){
   // One reset per browser. Keep records, bindings, display and pilot settings.
   Object.assign(profile,{credits:0,own:[],car:8,fresh12:true});
   delete profile.lastPaid;
   localStorage.removeItem(resumeKey)
 }else{
   profile.own=[...new Set(profile.own)].filter(i=>i!==8&&selectable.includes(i));
   if(!availableCars().includes(profile.car))profile.car=8;
   const d=JSON.parse(localStorage.getItem(resumeKey));
   if(d?.garage15&&circuits[d.track]&&availableCars().includes(d.id)&&Array.isArray(d.bots)&&d.bots.length===7&&d.serial!==profile.lastPaid)resumeData=d
 }
}catch{}
// Only change an existing graphics preference once on upgrade. Preserve bindings.
if(!profile.ultra){profile.renderMode='4k';profile.ultra=true}
if(!profile.keys.wiper)profile.keys.wiper=['KeyV','KeyB','KeyN',...Array.from({length:26},(_,j)=>'Key'+String.fromCharCode(65+j))].find(code=>!Object.values(profile.keys).includes(code));

if(!profile.keys.nitro){
 profile.keys.nitro=['ShiftLeft','ShiftRight','KeyN','KeyB','KeyX',...Array.from({length:26},(_,j)=>'Key'+String.fromCharCode(65+j))].find(k=>!Object.values(profile.keys).includes(k))
}
if(!profile.keys.atlas)profile.keys.atlas=['KeyM','KeyG','KeyJ',...Array.from({length:26},(_,j)=>'Key'+String.fromCharCode(65+j))].find(k=>!Object.values(profile.keys).includes(k));
profile.streetOwned=streetIds.filter(i=>Array.isArray(profile.streetOwned)&&profile.streetOwned.includes(i));
profile.dents??={};
if(![0,1,2].includes(profile.detail)||!profile.cityVersion&&profile.detail===2)profile.detail=1;
profile.cityVersion=20;
if(![0,1,2].includes(profile.traffic))profile.traffic=1;
if(!profile.season14){
 profile.season14=true;profile.track=0;
 profile.previousRecords=profile.records;profile.records=[]
}
// One-time garage reset. Keep earned ranks, circuits, records, controls and
// privately uploaded artwork. Old race snapshots must not restore a sold car.
if(!profile.garage15){
 const designs={};
 for(const id of selectable){
   const {paint,trim,letter,image,imageId}=profile.parts?.[id]||{};
   if(paint||trim||letter||image)designs[id]={paint,trim,letter,image,imageId}
 }
 Object.assign(profile,{garage15:true,credits:0,car:8,track:0,own:[],parts:{},designs});
 resumeData=null;delete profile.lastPaid;
 try{localStorage.removeItem(resumeKey)}catch{}
}
profile.unlocked=clamp(profile.unlocked|0,0,circuits.length-1);
profile.track=clamp(profile.track|0,0,profile.unlocked);
const save=()=>{try{localStorage.setItem(key,JSON.stringify(profile));return true}catch{return false}};
const rankSteps=[[0,'Новичок'],[1,'Гонщик'],[3,'Пилот'],[6,'Профессионал'],[10,'Голд'],[16,'Платина'],[25,'Чемпион'],[40,'Легенда']];
const rankIndex=()=>rankSteps.reduce((n,[v],i)=>profile.wins>=v?i:n,0);
function rankCard(){
 const n=rankIndex(),[base,title]=rankSteps[n],next=rankSteps[n+1];
 return '<div class="rankPanel"><div><b>'+title+'</b><span>Победы · '+profile.wins+'</span></div><div class="meter"><div style="width:'+(next?(profile.wins-base)/(next[0]-base)*100:100)+'%"></div></div><small>'+(next?'До ранга «'+next[1]+'» осталось побед — '+(next[0]-profile.wins):'Высший ранг')+'</small></div>'
}
const partsFor=id=>profile.parts[id]||{};
const performanceLevels=id=>(partsFor(id).motor||0)+(partsFor(id).tyres||0);
function blocked(track,id){
 if(track>profile.unlocked)return 'Займите первое место на трассе «'+circuits[track-1].name+'»';
 if(track===0&&id!==8)return 'Первый этап · только Rosso 19';
 if(id===8&&track>=3)return 'Для этапов 4–10 нужен другой болид';
 if(id===8&&track===2&&performanceLevels(8)<3)return 'Rosso 19 · мотор и сцепление — '+performanceLevels(8)+' из 3 нужных уровней';
 return ''
}
function awardStage(r){
 if(r.place!==1||r.bots.some(b=>b.dnf)||r.credited)return;
 r.credited=true;const before=rankIndex();profile.wins++;
 r.promoted=before!==rankIndex();
 if(r.tr.id===profile.unlocked&&r.tr.id<circuits.length-1){
   profile.track=++profile.unlocked;r.newStage=profile.track
 }
 if(r.tr.id===9)profile.champion=true
}
function selectTrack(i){
 if(i<=profile.unlocked){profile.track=i;if(!i)profile.car=8;save();showMenu();return}
 openDialog('locked','Этап '+(i+1)+' · '+circuits[i].name,'<p>'+blocked(i,profile.car)+'.</p><p>За первое место · '+price(prizeFor(profile.laps,1,8,profile.manual,i))+' '+coin+'</p>',
 [['К текущему этапу',()=>selectTrack(profile.unlocked)],['Закрыть',closeDialog]])
}
function stageCards(page=profile.track){
 const item=$('items');item.replaceChildren();
 choosePage(circuits.map((_,i)=>i),3,page,stageCards).forEach(i=>{
   const v=circuits[i],btn=document.createElement('button'),active=profile.track===i,locked=i>profile.unlocked;
   btn.className='card'+(active?' active':'')+(locked?' locked':'');btn.setAttribute('aria-pressed',active);
   btn.innerHTML='<i class="'+v.flag+'"></i>'+routes[i]+'<strong>'+v.name+'</strong>'+(locked?icon('lock','padlock'):active?icon('check','yes'):'');
   btn.setAttribute('aria-label','Этап '+(i+1)+' · '+v.name+(locked?' · закрыто':''));
   btn.prepend(thumbs[i]);btn.onclick=()=>selectTrack(i);item.append(btn)
 })
}
function showAdmission(){
 const i=profile.track,car=profile.car,reason=blocked(i,car);
 if(!reason)return false;
 if(i===0){
   openDialog('admission','Кубок Rosso','<p>На первом этапе все пилоты едут на Rosso 19.</p>',
    [['Выбрать Rosso 19',()=>selectTrack(0)],['Назад',closeDialog]]);
   return true
 }
 const third=i===2;
 openDialog('admission','Допуск к этапу','<p>'+reason+'.</p>'+(third?'<p>Купите любые три из шести улучшений мотора и сцепления или выберите другой болид.</p>':''),
 [[third?'Тюнинг Rosso 19':availableCars().length>1?'Выбрать болид':'В магазин',()=>showMenu(third||availableCars().length>1?2:1,third?8:availableCars()[1]||shopCar())],['Назад',closeDialog]]);
 return true
}
let pitPage=0;
const components={
 motor:['Двигатель','+7 км/ч и +5,2% к разгону',[350,700,1400]],
 tyres:['Сцепление','+5,2% к сцеплению и +4% к старту',[300,600,1200]],
 sound:['Звук двигателя','Более насыщенный выхлоп',[180,350,600]],
 sub:['Сабвуфер','Низкие частоты двигателя',[450]],
 rims:['Золотые диски','Обод и спицы',[320]],led:['Неон','Пороги, корма и свет на асфальте',[500]],
 halos:['Светящиеся обода','Неоновые кольца на всех колёсах',[420]],
 tips:['Титановый выхлоп','Расширенные синие насадки',[380]],
 wing:['Антикрыло GT','Карбон и двойная плоскость',[690]],
 splitter:['Сплиттер RS','Карбоновая передняя кромка',[410]],
 diffuser:['Диффузор GT','Девять задних рёбер',[540]],
 skirts:['Боковые лезвия','Широкие пороги с плавниками',[360]],
 tailbar:['Стоп-планка','Сегментированные задние огни',[430]],
 whitewall:['Белая полоса','Светлые боковины шин',[230]]
};
function fitPart(id,patch,cost=0){
 if(!garageCars().includes(id)||cost>profile.credits)return false;
 const old=partsFor(id);
 profile.parts[id]={...old,...patch};profile.credits-=cost;
 if(!save()){
   profile.parts[id]=old;profile.credits+=cost;
   openDialog('storage','Не удалось сохранить','<p>Проверьте свободное место и разрешение браузера на сохранение данных. Кредиты не списаны.</p>',[['Закрыть',closeDialog]]);
   return false
 }
 showMenu(2,id);return true
}
function install(id,k){
 const p=partsFor(id),pricing=components[k][2],max=pricing.length;
 const level=max===1?Number(!!p[k+'Owned']):p[k]||0;
 if(level===max&&max!==1)return;
 const cost=pricing[level]||0;
 const patch=max===1?{[k+'Owned']:true,[k]:!p[k]}:{[k]:level+1};
 return fitPart(id,patch,cost)
}
let auditionTimer=null;
function stopAudition(){
 if(auditionTimer===null)return;
 clearInterval(auditionTimer);auditionTimer=null;
 if(state==='menu')engine(0,0);
 const b=$('audition');
 if(b){b.classList.remove('playing');b.querySelector('span').textContent='Послушать'}
}
// The same ramp and synthesis chain as in the race, with only the inspected
// part substituted. Listening never changes mute, the car, or the balance.
function audition(id,part,stage){
 stopAudition();audioInit(true);
 if(!ac||!volume||!filter||!osc.length){$('audition').querySelector('span').textContent='Звук недоступен';return}
 const spec=tuned(id,{...partsFor(id),[part]:stage});
 const button=$('audition'),start=performance.now();
 button.classList.add('playing');button.querySelector('span').textContent='Остановить';
 const play=()=>{
   const t=(performance.now()-start)/1000;
   if(t>=3.2||dialog!=='motor'||document.hidden||state!=='menu'){stopAudition();return}
   const rpm=t<.31?.17:t<1.53?.17+.64*(t-.31):t<1.67?.93-(t-1.53)*2.65:t<2.35?.56+(t-1.67)*.52:.15+.76*Math.exp(-(t-2.35)*4.1);
   engine(rpm,t<2.35,spec,true)
 };
 auditionTimer=setInterval(play,28);play()
}
let fitting='';
function showDecor(id,k){
 const list=$('partsList'),scroll=list.scrollTop,p=partsFor(id);
 fitting=k===fitting?'':k;
 const look=fitting?{...p,[fitting]:true}:p;
 angle=['tips','wing','tailbar','diffuser'].includes(fitting)?3.26:0;
 queueMenu(id,look);
 drawPit(id);list.scrollTop=scroll
}
function drawPit(id){
 const p=partsFor(id),cfg=tuned(id,p),list=$('partsList');
 const box=$('pit');
 box.hidden=false;
 $('pitName').textContent=cfg[0];
 $('pitStats').textContent=cfg[4]+' км/ч · 0–100 за '+sprintTime(id,p).toFixed(2).replace('.',',')+' с';
 all('[data-pit]').forEach((el,i)=>{
   el.classList.toggle('active',i===pitPage);
   el.onclick=()=>{pitPage=i;if(fitting||previewingPaint){previewingPaint=false;showDecor(id,'')}else drawPit(id)}
 });
 list.replaceChildren();list.scrollTop=0;
 if(profile.dents[id]?.some(x=>x>0)&&pitPage===0){
   const repair=document.createElement('button');repair.className='repair20';
   repair.textContent='Выправить кузов · бесплатно';
   repair.onclick=()=>{delete profile.dents[id];save();showMenu(2,id)};list.append(repair)
 }
 if(pitPage===1){paintShop(id,list);return}
 if(pitPage===2){
   const palette=document.createElement('div');palette.className='palette';palette.innerHTML='<b>Цвет неона</b>';
   glowColors.forEach((color,i)=>{
     const btn=document.createElement('button');btn.style.setProperty('--swatch',color);
     btn.setAttribute('aria-label',['Голубой','Малиновый','Фиолетовый','Лаймовый','Оранжевый'][i]);
     btn.setAttribute('aria-pressed',(p.hue||0)===i);
     btn.onclick=()=>{
       const trial=fitting;
       if(fitPart(id,{hue:i})&&(trial||!p.led&&!p.halos))showDecor(id,trial||'led')
     };
     palette.append(btn)
   });
   list.append(palette)
 }
 for(const k of (pitPage===0?['motor','tyres','sound','sub']:['led','halos','wing','tips','rims','splitter','diffuser','skirts','tailbar','whitewall'])){
   const [label,desc,prices]=components[k],single=prices.length===1;
   const level=single?Number(!!p[k+'Owned']):p[k]||0,cost=prices[level]||0;
   const row=document.createElement('div'),b=document.createElement('button');
   row.className='component';
   row.innerHTML='<div><b>'+label+'</b>'+(single?'':'<em>'+level+' / 3</em>')+'<small>'+desc+'</small></div>';
   b.innerHTML=cost?coin+price(cost):single?p[k]?'Снять':'Поставить':'Макс.';
   b.disabled=cost>profile.credits||!cost&&!single;
   b.title=cost>profile.credits?'Не хватает '+price(cost-profile.credits):label;
   b.setAttribute('aria-label',label+' · '+(cost?'Купить за '+price(cost):b.textContent));
   b.onclick=()=>{
     b.disabled=true;const scroll=list.scrollTop;
     if(install(id,k)&&pitPage===2&&['tips','wing','tailbar','diffuser'].includes(k)){angle=3.26;if(!menuPending)view.menu(angle)}
     list.scrollTop=scroll
   };
   const inspect=()=>partShop(id,k,single?!!p[k]:level===prices.length);
   if(pitPage===0){
     row.className+=' motorRow';b.innerHTML='Осмотреть ›';b.disabled=false;b.title='Посмотреть деталь и улучшения';
     b.setAttribute('aria-label',label+' · открыть улучшения');
     b.onclick=e=>{e.stopPropagation();inspect()};row.onclick=inspect
   }else{
     const open=document.createElement('button');open.className='inspectDecor';
     open.setAttribute('aria-label',label+' · осмотр в 3D');
     open.innerHTML='<b>'+label+' <i>3D</i></b><small>'+desc+'</small>';
     open.onclick=inspect;
     row.replaceChildren(open)
   }
   if(pitPage===2&&cost){
     const tryOn=document.createElement('button');tryOn.className='tryOn';
     tryOn.textContent=fitting===k?'Снять':'Примерить';
     tryOn.setAttribute('aria-pressed',fitting===k);
     tryOn.setAttribute('aria-label',tryOn.textContent+' · '+label);
     tryOn.onclick=()=>showDecor(id,k);row.append(tryOn)
   }
   row.append(b);list.append(row)
 }
 const note=document.createElement('p');
 note.textContent=pitPage===2?'Нажмите на название, чтобы сравнить в 3D. Установка купленных деталей бесплатна.':id===8?'Допуск на Фудзи · '+Math.min(3,performanceLevels(8))+'/3 уровней мотора и сцепления.':'Детали устанавливаются сразу после покупки.';
 list.append(note)
}
const finishNames=['Обычная','Радуга','Ультрафиолет','Северное сияние'];
function paintCost(id,v){
 const p=partsFor(id),current=tuned(id,p);
 if((p.finish||'solid')===v.finish&&current[1].toLowerCase()===v.paint.toLowerCase()&&current[2].toLowerCase()===v.trim.toLowerCase())return 0;
 return v.finish==='solid'?100:500
}
let previewingPaint=false;
function paintShop(id,list){
 const p=partsFor(id),cfg=tuned(id,p);
 let image=p.image,imageId=p.imageId,finish=p.finish||'solid',busy=false;
 list.innerHTML='<div class="finishes" id="finishes"></div>'+
 '<div class="paintRow"><label>Кузов<input type="color" id="paintColor"></label><label>Акцент<input type="color" id="trimColor"></label></div>'+
 '<div id="paintBill" aria-live="polite"></div>'+
 '<div class="stickers"><input type="text" maxlength="14" id="letter" placeholder="Текст наклейки" aria-label="Текст наклейки"><label>+ Фото<input id="importSticker" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Загрузить наклейку"></label></div>'+
 '<div class="stickerRow"><canvas id="vinylSample" width="560" height="100"></canvas><button id="clearVinyl">Убрать</button></div>'+
 '<div class="paintTools"><button id="factory">Заводская</button><button id="applyStyle">Применить</button></div><p id="fileStatus">PNG, JPG или WebP · до 6 МБ. Фото видно только на этом устройстве.</p>';
 const color=$('paintColor'),trim=$('trimColor'),text=$('letter'),sample=$('vinylSample'),file=$('importSticker'),apply=$('applyStyle'),status=$('fileStatus');
 color.value=cfg[1];trim.value=cfg[2];text.value=p.letter||'';
 const data=()=>({paint:color.value,trim:trim.value,finish,letter:text.value.trim().slice(0,14),image,imageId});
 const redraw=()=>{
   const v=data(),cost=paintCost(id,v),c=sample.getContext('2d');
   c.fillStyle=color.value;
   if(finish!=='solid'){
     const g=c.createLinearGradient(0,0,558,0),base=new T.Color(v.paint).convertLinearToSRGB();
     for(let j=0;j<=16;j++){
       const rgb=coatPalette({kind:finish,offset:0},j*tau/16,base);
       g.addColorStop(j/16,'rgb('+rgb.map(q=>Math.round(q*255)).join(',')+')')
     }
     c.fillStyle=g
   }
   c.fillRect(0,0,560,100);
   if(v.image||v.letter)drawVinyl(c,v,32,8,496,84);
   else{c.fillStyle=trim.value;c.fillRect(0,70,560,18)}
   for(const btn of all('[data-finish]'))btn.setAttribute('aria-pressed',finish===btn.dataset.finish);
   $('paintBill').textContent=cost>profile.credits?'Не хватает '+price(cost-profile.credits)+' кредитов · примерка бесплатна':
     cost?'Цена за два цвета · наклейки бесплатно':'Кузов и акцент вместе · 100 / 500 кредитов';
   apply.disabled=busy||cost>profile.credits;
   apply.innerHTML=cost?'Покрасить '+coin+price(cost):'Применить'
 };
 const preview=()=>{
   if(tab!==2||pitPage!==1||chosen!==id||$('paintColor')!==color)return;
   redraw();previewingPaint=true;
   queueMenu(id,{...p,...data()})
 };
 finishes.forEach((f,i)=>{
   const b=document.createElement('button');b.dataset.finish=f;
   b.innerHTML='<i></i><strong>'+finishNames[i]+'</strong><span>'+coin+(i?500:100)+'</span>';
   b.onclick=()=>{finish=f;preview()};$('finishes').append(b)
 });
 text.oninput=trim.oninput=color.oninput=redraw;
 text.onchange=trim.onchange=color.onchange=preview;redraw();
 $('clearVinyl').onclick=()=>{text.value='';image=imageId=undefined;file.value='';preview()};
 if(profile.designs?.[id]){
   const restore=document.createElement('button');restore.className='restorePaint';restore.textContent='Примерить прежнюю окраску и наклейки';
   restore.onclick=()=>{
     const d=profile.designs[id];
     color.value=d.paint||cars[id][1];trim.value=d.trim||cars[id][2];finish='solid';
     text.value=d.letter||'';image=d.image;imageId=d.imageId;preview()
   };list.append(restore)
 }
 $('factory').onclick=()=>{
   color.value=cars[id][1];trim.value=cars[id][2];finish='solid';text.value='';image=imageId=undefined;file.value='';preview()
 };
 apply.onclick=()=>{
   if(busy||$('applyStyle')!==apply)return;
   const v=data(),cost=paintCost(id,v);
   if(cost>profile.credits)return;
   apply.disabled=true;fitPart(id,v,cost)
 };
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>6291456){status.textContent='Выберите PNG, JPG или WebP до 6 МБ.';return}
   busy=apply.disabled=file.disabled=true;
   try{
     const pic=await createImageBitmap(f),tile=canvas(256,72);
     const z=Math.min(256/pic.width,72/pic.height),w=pic.width*z,h=pic.height*z;
     tile.imageSmoothingQuality='high';tile.drawImage(pic,(256-w)/2,(72-h)/2,w,h);pic.close();
     let raw='';const pixels=tile.getImageData(0,0,256,72).data;
     for(let j=0;j<pixels.length;j+=4096)raw+=String.fromCharCode(...pixels.subarray(j,j+4096));
     image=btoa(raw);imageId=token();preview();status.textContent='Нажмите «Применить». Фото останется на этом устройстве.'
   }catch{status.textContent='Не удалось прочитать изображение. Выберите другой файл.'}
   finally{file.disabled=busy=false;if($('importSticker')===file)redraw()}
 }
}

const lapLabel=n=>n+(n===5?' кругов':' круга');
const shop=selectable.slice().sort((a,b)=>cars[a][7]-cars[b][7]);
const shopCar=()=>shop.find(i=>i!==8&&!profile.own.includes(i))??profile.car;
function forgetRun(){resumeData=null;try{localStorage.removeItem(resumeKey)}catch{}}
function checkpoint(){
 if(!race||race.free||race.online||race.finished||!['race','paused'].includes(state)||race.time<.01)return;
 const {tr,cfg,...data}=race;data.track=tr.id;data.garage15=true;
 resumeData=data;
 try{localStorage.setItem(resumeKey,JSON.stringify(data))}catch{}
}
function choosePage(ids,size,i,onPage){
 const n=Math.ceil(ids.length/size),p=Math.max(0,Math.floor(ids.indexOf(i)/size));
 $('paging').hidden=n<=1;
 $('pageNo').textContent=(p+1)+' / '+n;
 $('prev').onclick=()=>onPage(ids[wrap(p-1,n)*size]);$('next').onclick=()=>onPage(ids[(p+1)%n*size]);
 return ids.slice(p*size,(p+1)*size)
}
function changeLaps(n){profile.laps=clamp(profile.laps+n,2,5);save();drawLaps()}
function drawLaps(){
 $('lapsVal').textContent=profile.laps;
 $('stageInfo').innerHTML='Этап '+(profile.track+1)+' / 10 <b>·</b> За победу '+coin+price(prizeFor(profile.laps,1,8,profile.manual,profile.track))+' <b>·</b> '+rankSteps[rankIndex()][1];
 $('less').disabled=profile.laps===2;$('more').disabled=profile.laps===5;
 $('stats').innerHTML=[['road',(circuits[profile.track].L/1000).toFixed(2).replace('.',',')+' км'],['flag',lapLabel(profile.laps)],['users','8 пилотов']].map(([ic,v])=>'<span>'+icon(ic)+v+'</span>').join('')
}
$('less').onclick=()=>changeLaps(-1);$('more').onclick=()=>changeLaps(1);
$('lobby').onclick=()=>duelScreen();
function showStreets(){
 showMenu(3,streetIds.includes(tourCar())?tourCar():streetIds[0])
}
$('cityStore').onclick=showStreets;
$('raceStore').onclick=()=>showMenu(1);
$('roam').onclick=()=>atlasScreen();
$('atlasBtn').onclick=()=>atlasScreen(true);
$('map').onclick=()=>{if(race?.free)atlasScreen(true)};
let view,tab=0,chosen=profile.car,state='menu',race,clock,count,lastCount,pending=0,angle=0,held={},dialog='';
const thumbs=circuits.map((_,i)=>panorama(i,true));
function route(i){
 const tr=circuits[i],unit=Math.min(106/tr.w,68/tr.h);
 let ps=tr.ps.filter((p,j)=>j%8===0).map(p=>[(60+(p.x-tr.minX-tr.w/2)*unit).toFixed(1),(40+(p.z-tr.minZ-tr.h/2)*unit).toFixed(1)]);
 return '<svg class="path" viewBox="0 0 120 80"><path d="M'+ps.join(' L')+'Z"/><circle fill="#ff2136" stroke-width="1.5" cx="'+ps[0][0]+'" cy="'+ps[0][1]+'" r="4.3"/></svg>'
}
const routes=circuits.map((_,i)=>route(i));
function setMode(manual){
 profile.manual=manual;save();drawLaps();
 all('[data-mode]').forEach((el,i)=>{el.classList.toggle('active',!!i===manual);el.setAttribute('aria-pressed',!!i===manual)});
 $('shifts').hidden=!manual
}
function showMenu(t=0,id=profile.car){
 releaseLook(true);
 if(view.land)exitCoast(view);
 if(t!==2)$('partsList').replaceChildren();
 if(t!==1&&t!==3)$('carInfo').replaceChildren();
 $('dialog').replaceChildren();
 fitting='';previewingPaint=false;
 clearInterval(settleTimer);closeDialog();state='menu';tab=t;chosen=id;angle=0;resetKeys();engine(0,0);
 if(view.seatRig){view.seatRig.base.remove?.();view.seatRig.visor?.remove?.();view.seatRig=null;$('interior').width=1;$('interior').height=1}
 $('hud').hidden=true;$('menu').hidden=false;
 $('raceInfo').hidden=!!t;$('spin').hidden=!t;$('carInfo').hidden=t!==1&&t!==3;
 $('catalogs').hidden=t!==1&&t!==3;$('caption').hidden=!$('catalogs').hidden;
 $('raceStore').setAttribute('aria-pressed',t===1);
 $('cityStore').setAttribute('aria-pressed',t===3);
 $('carInfo').classList.toggle('street',t===3);$('pit').hidden=t!==2;
 if(t===2&&!garageCars().includes(id))id=chosen=profile.car;
 all('[data-tab]').forEach((el,i)=>el.classList.toggle('active',i===(t===3?1:t)));
 const tr=circuits[profile.track],item=$('items'),cur=$('current'),cta=$('go');
 $('pilotName').textContent=profile.nick||'Мой ник';
 $('balance').textContent=price(profile.credits);cta.disabled=false;cur.disabled=false;
 $('caption').textContent=t===2?'Мои машины':t?'Выбор болида':'Выбор трассы';
 item.replaceChildren();
 if(!t){
   $('nation').className=tr.flag;$('country').textContent=tr.country;$('name').textContent=tr.name;
   $('country').innerHTML=tr.country+' <span id="weather">'+tr.weather+'</span>';
   $('name').classList.toggle('long',tr.name.length>6);drawLaps();
   const rec=profile.records[profile.track],old=profile.previousRecords?.[profile.track];
   $('best').textContent=rec?'Рекорд круга  '+fmt(rec):old?'Рекорд на прежней трассе  '+fmt(old):'';
   cur.innerHTML='<span>Болид</span> <b>'+cars[id][0]+'</b>'+icon('chev');
   cur.onclick=()=>showMenu(1);
   cta.innerHTML='<span>На старт</span>'+icon('double');cta.onclick=start;
   const reason=blocked(profile.track,profile.car);
   if(!profile.track&&!reason&&!rec&&!old)$('best').textContent='Первый этап · только Rosso 19';
   if(reason){
     $('best').textContent=reason;
     cta.innerHTML='<span>'+(!profile.track?'Выбрать Rosso 19':profile.track===2?'В гараж':'Сменить болид')+'</span>'+icon('double');
     cta.onclick=!profile.track?()=>selectTrack(0):()=>showMenu(availableCars().length>1||profile.track===2?2:1,profile.track===2?8:availableCars()[1]||shopCar())
   }
   stageCards()
 }else{
   const car=tuned(id,partsFor(id)),owned=garageCars().includes(id),urban=streetIds.includes(id);
   if(t===2)drawPit(id);
   else $('carInfo').innerHTML='<div class="over line">'+(urban?streetSpecs[id-20][1]:id===8?'Стартовый болид':owned?'Куплен':'Магазин')+'  /  № '+car[3]+'</div><h1>'+car[0]+'</h1>'+
    [['Скорость',car[4]+' км/ч',car[4]/406],['Старт · 0–100 км/ч',sprintTime(id,partsFor(id)).toFixed(2).replace('.',',')+' с',car[5]*car.start/25],['Управляемость',Math.round(car[6]*80)+'%',car[6]/1.45],['Нитро',car.tank.toFixed(1).replace('.',',')+' с · +'+Math.round(car.power*1.17*3.6)+' км/ч',car.power/13.3]].map(([key,v,p])=>'<div class="spec">'+key+'<b>'+v+'</b></div><div class="meter"><div style="width:'+Math.min(100,p*100)+'%"></div></div>').join('');
   let ids=choosePage(t===2?garageCars():t===3?streetIds:shop,3,id,i=>showMenu(t,i));
   ids.forEach(i=>{
     const btn=document.createElement('button'),c=cars[i],bought=garageCars().includes(i);
     btn.className='card livery'+(i===id?' active':'');btn.style.setProperty('--paint',partsFor(i).paint||c[1]);
     btn.innerHTML='<strong>'+c[0]+'</strong><span>'+(i===8?((profile.car===8?icon('check'):'')+'Стартовый'):bought?icon('check')+((i>=20?tourCar():profile.car)===i?'Выбран':'Куплен'):coin+price(c[7]))+'</span>';
     btn.onclick=()=>showMenu(t,i);item.append(btn)
   });
   cur.innerHTML='К трассам'+icon('chev');
   cur.onclick=()=>showMenu();
   if((t===1||t===3)&&owned){
     cur.innerHTML='Тюнинг'+icon('chev');cur.onclick=()=>showMenu(2,id)
   }
   if(urban){
     if(t===2){cur.innerHTML='К городским авто'+icon('chev');cur.onclick=()=>showMenu(3,id)}
     if(owned){
       cta.innerHTML='<span>В мир</span>'+icon('double');
       cta.onclick=()=>{profile.tourId=id;save();atlasScreen()}
     }else if(profile.credits<car[7]){
       cta.disabled=true;cta.innerHTML='Не хватает '+coin+price(car[7]-profile.credits)
     }else{
       cta.innerHTML='<span>Купить</span>'+coin+price(car[7]);
       cta.onclick=()=>{
         if(profile.streetOwned.includes(id)||profile.credits<car[7])return;
         const prior=profile.tourId;
         profile.streetOwned.push(id);profile.credits-=car[7];profile.tourId=id;
         if(!save()){
           profile.streetOwned.pop();profile.credits+=car[7];profile.tourId=prior;
           openDialog('storage','Покупка отменена','Недостаточно места для сохранения. Деньги не списаны.',[['Закрыть',closeDialog]]);return
         }
         showMenu(3,id)
       }
     }
   }else if(owned&&id!==8&&!profile.track){
     cta.innerHTML='<span>Выбрать для этапа 2</span>'+icon('double');
     cta.onclick=()=>{profile.car=id;profile.track=1;save();showMenu()}
   }else if(owned){
     cta.innerHTML='<span>'+(profile.car===id?'На старт':'Выбрать')+'</span>'+icon('double');
     cta.onclick=profile.car===id?start:()=>{profile.car=id;save();showMenu()}
   }else if(!profile.unlocked){
     cta.disabled=true;cta.textContent='После победы в Альпах'
   }else if(profile.credits>=car[7]){
     cta.innerHTML='<span>Купить</span>'+coin+price(car[7]);
     cta.onclick=()=>{
       if(!profile.unlocked||id===8||profile.credits<car[7]||profile.own.includes(id))return;
       profile.own.push(id);profile.car=id;if(!profile.track)profile.track=1;profile.credits-=car[7];save();showMenu(1,id)
     }
   }else{
     cta.disabled=true;cta.innerHTML='Не хватает '+coin+price(car[7]-profile.credits)
   }
 }
 queueMenu(id,partsFor(id))
}
all('[data-tab]').forEach((el,i)=>el.onclick=()=>showMenu(i,i===1?shopCar():profile.car));
all('[data-mode]').forEach((el,i)=>el.onclick=()=>setMode(!!i));
// Orbit is transient, independent of steering, replays and saved camera mode.
let dragCam=null,orbitTarget=0,orbitLast=0,menuJob=0,menuPending=false;
function releaseLook(reset=false){
 dragCam=null;orbitTarget=0;
 if(reset&&view){view.orbit=0;orbitLast=0}
 $('hud').classList.remove('looking')
}
$('hud').onpointerdown=e=>{
 if(state!=='race'||dialog||e.button!==0||e.pointerType==='touch'||profile.high==='seat'||e.target.closest?.('button,#map,#tourHud,.drivepad,.topleft,.topright,#accessories,.dash'))return;
 dragCam={x:e.clientX,angle:view.orbit||0,id:e.pointerId};
 orbitTarget=dragCam.angle;$('hud').setPointerCapture(e.pointerId);$('hud').classList.add('looking');e.preventDefault()
};
$('hud').onpointermove=e=>{
 if(dragCam?.id===e.pointerId)orbitTarget=dragCam.angle-(e.clientX-dragCam.x)*tau/Math.max(300,Math.min(innerWidth*.51,620))
};
$('hud').onpointerup=$('hud').onpointercancel=$('hud').onlostpointercapture=e=>{
 if(dragCam?.id===e.pointerId)releaseLook()
};
function orbitStep(now){
 const dt=clamp((now-orbitLast)*.001,.001,.12);orbitLast=now;
 if(!dragCam&&!view.orbit)return;
 const old=view.orbit||0;
 view.orbit=dragCam?orbitTarget:signed(old)*Math.exp(-dt*9.5);
 if(Math.abs(view.orbit)<.002)view.orbit=0;
 if(view.orbit!==old)view.lastS=null
}
// Let the newly selected controls paint first. A superseded preview must not
// paint a car or description on another tab, or over the starting grid.
function queueMenu(id,parts){
 const token=++menuJob,track=profile.track,t=tab;
 const draw=()=>{
   if(token!==menuJob||state!=='menu'||tab!==t||chosen!==id)return;
   const same=view instanceof View&&!view.driving&&view.tr?.id===track&&view.angle===angle&&view.look==='circuit:'+visualKey(id,parts);
   if(!same){view.load(track,id,parts);view.menu(angle)}
   menuPending=false;
   $('view').classList.remove('switching')
 };
 if(!view.tr||!window.requestAnimationFrame||view.id===id&&view.tr.id===track&&!view.driving){
   draw();return
 }
 menuPending=true;$('view').classList.add('switching');
 if(view instanceof LiteView)view.preview=null;
 requestAnimationFrame(()=>requestAnimationFrame(draw))
}

let spinX,spinFrame=false;
$('spin').onpointerdown=e=>{spinX=e.clientX;$('spin').setPointerCapture(e.pointerId)};
$('spin').onpointermove=e=>{if($('spin').hasPointerCapture(e.pointerId)){angle+=(e.clientX-spinX)*.013;spinX=e.clientX;
 if(!spinFrame){spinFrame=true;requestAnimationFrame(()=>{spinFrame=false;if(state==='menu'&&tab&&!menuPending)view.menu(angle)})}}};
function openDialog(kind,title,html,actions){
 dialog=kind;$('overlay').hidden=false;
 $('dialog').innerHTML='<h2>'+title+'</h2>'+html;
 actions.forEach(([label,action],i)=>{
  let b=document.createElement('button');b.className=i?'secondary':'primary';b.textContent=label;b.onclick=action;$('dialog').append(b)
 });
 $('dialog').scrollTop=0
}
function closeDialog(){stopAudition();binding='';dialog='';$('overlay').hidden=true}
const keyName=key=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Пробел',Escape:'Esc',ShiftLeft:'Лев. Shift',ShiftRight:'Пр. Shift'})[key]||key.replace(/^(Key|Digit)/,'');
let binding='';
function setupKeys(){
 binding='';
 const items=Object.keys(defaults).map(k=>'<label>'+labels[k]+'<button class="bind" data-bind="'+k+'">'+keyName(profile.keys[k])+'</button></label>').join('');
 openDialog('keys','Настройки','<label class="quality">Детализация<select id="detail"><option value="2">Ультра · текстуры до 8K</option><option value="1">Высокая · стандарт 4K</option><option value="0">Лёгкая</option></select></label><p id="detailInfo"></p><label class="quality">Разрешение графики<select id="quality"><option value="8k">8K · 7680 × 4320</option><option value="4k">4K · 3840 × 2160</option><option value="auto">Авто · до 4K</option><option value="2k">2K · 2560 × 1440</option><option value="hd">Full HD · 1920 × 1080</option></select></label><label class="quality">Лимит FPS<select id="fpsLimit">'+limits.map(n=>'<option value="'+n+'">'+(n?n+' FPS':'Без ограничения')+'</option>').join('')+'</select></label><p id="resolution"></p><label class="quality">Трафик в мире<select id="traffic"><option value="0">Редкий</option><option value="1">Обычный</option><option value="2">Плотный</option></select></label><p>В поездке с другом плотность задаёт ведущий. Ультра повышает качество моделей и текстур. Разрешение кадра выбирается отдельно.</p><h3>Управление</h3><p id="keyTip">Нажмите кнопку с клавишей и выберите новую. Стрелки тоже работают. Настройки сохраняются автоматически.</p><div class="keys">'+items+'</div><p>Кнопка камеры переключает вид сзади, из кабины и сверху. В кабине доступны дворники. Поворачивайте сами. Перед виражами тормозите, на мокром покрытии отпускайте газ. В тумане включите жёлтый свет. На телефоне удерживайте стрелку и педаль одновременно.</p>',[['Готово',closeDialog],['Стандартные клавиши',()=>{profile.keys={...defaults};save();setupKeys()}]]);
 $('traffic').value=profile.traffic;
 $('traffic').onchange=()=>{profile.traffic=Number($('traffic').value);save()};
 const detail=$('detail');detail.value=String(profile.detail);
 const details=()=>{$('detailInfo').textContent=profile.detail!==view.detail&&view.renderer?'Новый профиль применится после перезагрузки игры.':view.renderer?'Текстуры болида до '+Math.round(view.paintScale*1024)+' пикселей. '+(view.detail?'Отражения окружения на кузове.':'Упрощённое освещение.'):'Включён режим совместимости. Для объёмного освещения нужен WebGL.'};
 detail.onchange=()=>{profile.detail=Number(detail.value);save();details()};details();
 const fps=$('fpsLimit');fps.value=String(profile.fps);
 fps.onchange=()=>{profile.fps=Number(fps.value);nextFrame=0;save()};
 const menu=$('quality'),ultraFrame=menu.querySelector?.('option[value="8k"]');
 const allow8k=globalThis.voltMaxSize>=7680&&!!view.renderer;
 if(ultraFrame&&!allow8k){ultraFrame.disabled=true;ultraFrame.textContent='8K · нужен совместимый WebGL 2'}
 menu.value=!allow8k&&profile.renderMode==='8k'?'4k':profile.renderMode||'4k';
 const readout=()=>{$('resolution').textContent='Кадр '+view.el.width+' × '+view.el.height+' · '+(menu.value==='auto'||menu.value==='4k'&&!profile.fixedGraphics?'В гонке детализация трассы подстраивается под частоту кадров.':'Фиксированное качество с учётом пропорций экрана.')};
 menu.onchange=()=>{profile.fixedGraphics=true;profile.renderMode=menu.value;save();view.quality=1;view.menu(angle);readout()};readout();
 all('[data-bind]').forEach(b=>b.onclick=()=>{
   all('[data-bind]').forEach(n=>{n.classList.remove('edit');n.textContent=keyName(profile.keys[n.dataset.bind])});
   binding=b.dataset.bind;b.textContent='…';b.classList.add('edit');$('keyTip').textContent=labels[binding]+' · нажмите новую клавишу'
 })
}
$('tips').onclick=setupKeys;
function assignKey(code){
 if(!/^(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Escape|Space|Enter|Shift(Left|Right)|Minus|Equal|Comma|Period|Numpad\d)$/.test(code)){
   $('keyTip').textContent='Выберите букву, цифру, стрелку, Shift, Enter, Esc или пробел.';return
 }
 const swap=Object.keys(profile.keys).find(k=>profile.keys[k]===code);
 if(swap)profile.keys[swap]=profile.keys[binding];
 profile.keys[binding]=code;save();setupKeys()
}
function actionOf(code){
 return Object.keys(defaults).find(k=>profile.keys[k]===code)||(code.startsWith('Shift')&&profile.keys.nitro.startsWith('Shift')?'nitro':null)||({ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',Equal:'up',Minus:'down',KeyP:'pause'})[code]
}
$('fullscreen').hidden=!document.fullscreenEnabled;
$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
function audioIcons(){all('.sound').forEach(el=>{el.innerHTML=icon(profile.audio?'audio':'mute');el.setAttribute('aria-pressed',profile.audio)})}
let ac,volume,filter,subGain,subOsc,osc=[];
function audioInit(listen=false){
 if(!profile.audio&&!listen)return;
 try{
  if(ac){ac.resume();return}
  ac=new (window.AudioContext||window.webkitAudioContext)();
  volume=ac.createGain();volume.gain.value=0;
  subGain=ac.createGain();subGain.gain.value=0;subOsc=ac.createOscillator();subOsc.type='sine';
  subOsc.connect(subGain);subGain.connect(volume);subOsc.start();
  filter=ac.createBiquadFilter();filter.frequency.value=1380;filter.Q.value=1;
  volume.connect(filter);filter.connect(ac.destination);
  for(const [type,gain] of [['sawtooth',.8],['triangle',.65],['sawtooth',.22]]){
   let o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=gain;o.connect(g);g.connect(volume);o.start();osc.push(o)
  }
 }catch{}
}
function engine(rpm,gas,cfg=race?.cfg,listen=false){
 if(!ac||!volume)return;
 const t=ac.currentTime;
 if(typeof patrolSound==="function"&&(race?.free||sirenGain))patrolSound(rpm&&profile.audio&&race?.free?race:null,t);
 volume.gain.setTargetAtTime((listen||profile.audio)&&rpm?(gas?.068:.03):0,t,.04);
 const pitch=cfg?.[8]==='street'?streetSpecs[cfg[3]-20][14]:1;
 const level=cfg?.sound||0,boost=state==='race'&&race.boosting;
 filter.frequency.setTargetAtTime(1380+level*340+(boost?700:0),t,.08);
 subGain.gain.setTargetAtTime(cfg?.sub?1.38:0,t,.05);
 subOsc.frequency.setTargetAtTime(36+rpm*43,t,.044);
 osc.forEach((o,i)=>o.frequency.setTargetAtTime(pitch*(40+rpm*257)*(1-.053*level)*(boost?1.09:1)*[1,2.01,3.98-level*.326][i],t,.045))
}
function beep(f){
 if(!ac||!profile.audio)return;
 const g=ac.createGain(),o=ac.createOscillator();o.frequency.value=f;
 o.connect(g);g.connect(ac.destination);g.gain.value=.105;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.32);o.start();o.stop(ac.currentTime+.33)
}
all('.sound').forEach(b=>b.onclick=()=>{profile.audio=!profile.audio;audioInit();audioIcons();save();engine(0,0);if(profile.audio)beep(750)});
function resetKeys(){releaseLook(true);held={};all('.pressed').forEach(b=>b.classList.remove('pressed'))}
let savedAt=0,settleTimer=null;
function leaveMenu(){
 shutdown();clearLink();clearInterval(settleTimer);showMenu()
}
function start(){
 if(resumeData&&!blocked(resumeData.track,resumeData.id)){
   const d=resumeData;
   openDialog('resume','Сохранённый заезд','<p>'+circuits[d.track].name+' · '+cars[d.id][0]+' · круг '+d.lap+' из '+d.laps+' · '+fmt(d.time)+'</p>',[
     ['Продолжить',()=>{const r=new Race(d.track,d.id,d.manual,d.laps);Object.assign(r,d);r.best=d.best??Infinity;
       if(!d.season14){
         const scale=r.tr.L/r.tr.oldL;
         r.s*=scale;r.head=-r.tr.at(r.s).yaw;r.best=Infinity;r.legacy=true;
         for(const b of r.bots)b.s*=scale
       }
       launch(r)}],
     ['Начать новый заезд',()=>{forgetRun();start()}],['Назад',closeDialog]
   ]);return
 }
 if(showAdmission())return;
 launch(new Race(profile.track,profile.car,profile.manual,profile.laps))
}
function lightState(){
 for(const [k,id] of [['lights','lightBtn'],['fogs','fogBtn']]){
   $(id).classList.toggle('on',race[k]);$(id).setAttribute('aria-pressed',race[k])
 }
}
function setPilotName(value){
 profile.nick=cleanName(value);save();
 $('pilotName').textContent=profile.nick||'Мой ник'
}
$('pilot').onclick=()=>{
 const accept=()=>{
   const value=$('pilotInput').value;
   if(value.trim()&&!cleanName(value)){
     $('nickHint').textContent='Используйте буквы, цифры, пробел, точку, дефис или подчёркивание.';return
   }
   setPilotName(value);closeDialog()
 };
 openDialog('pilot','Ник пилота',rankCard()+'<div class="form"><label>Ваш ник<input id="pilotInput" maxlength="16" placeholder="Пилот" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></div><p id="nickHint">До 16 символов. Ник виден над болидом и в лобби.</p>',[['Сохранить',accept],['Отмена',closeDialog]]);
 const input=$('pilotInput');input.value=profile.nick;
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();accept()}};
 input.focus();input.select()
};
let tags=[],tagW=0,tagH=0;
function prepareTags(r){
 const root=$('driverTags');root.replaceChildren();tagW=0;
 r.name=(r.online?room?.pilot.name:profile.nick)||(r.online?(r.host?'Пилот 1':'Пилот 2'):'Пилот');
 tags=[r,...r.bots].map(o=>{
   const el=document.createElement('span'),me=o===r;
   el.className='driverTag'+(me?' local':o.remote?' friend':'');
   el.textContent=o.name;el.style.setProperty('--team',o.cfg?.[1]||o.style?.paint||cars[o.id][1]);root.append(el);
   return {o,el,me,anchor:new THREE.Vector3()}
 })
}
// Project each name from its own car, then move crowded labels up just
// enough to keep the nearest drivers legible on a tight starting grid.
function drawTags(r,camera){
 const W=innerWidth,H=innerHeight,inside=camera==='seat',active=[],cam=view.cam;
 const resize=tagW!==W||tagH!==H;tagW=W;tagH=H;
 const range=Math.min(118,1.52/r.tr.fog*(r.fogs?1.44:1));
 for(const tag of tags){
   const {el,o,me,anchor}=tag;
   if(resize){tag.w=el.offsetWidth||60;tag.h=el.offsetHeight||20}
   if((me&&inside)||(!me&&(o.finish||o.dnf))){el.style.visibility='hidden';continue}
   let x,y,d;
   if(cam){
     const delta=me||r.free?0:raceGap(o,r);
     if(!me&&(delta<=(inside||view.orbit?-180:-30)||delta>=295)){el.style.visibility='hidden';continue}
     const p=r.free?{x:o.px,z:o.pz}:r.tr.at(o.s,o.x);
     anchor.set(p.x,1.35+(r.free?o.y:0),p.z);
     d=anchor.distanceTo(cam.position);
     anchor.project(cam);
     if(anchor.z>1||anchor.z< -1){el.style.visibility='hidden';continue}
     x=(.5+.5*anchor.x)*W;y=(.5-.5*anchor.y)*H
   }else if(view.tagPoint||r.free){
     const p=r.free?o.portTag:view.tagPoint(o,me);
     if(!p){el.style.visibility='hidden';continue}
     x=p[0]*W;y=p[1]*H;d=p[2]
   }else{el.style.visibility='hidden';continue}
   if(!Number.isFinite(x+y+d)||x<0||x>W||y<0||y>H||(!me&&d>=range)){
     el.style.visibility='hidden';continue
   }
   tag.x=clamp(x,tag.w/2+3,W-tag.w/2-3);tag.y=y-8;tag.d=me?0:d;
   active.push(tag)
 }
 active.sort((a,b)=>a.d-b.d);
 const used=[];
 for(const t of active){
   const {el,w,h,x,d}=t;
   let y=t.y;
   for(let j=0;j<=used.length;j++){
     let next=y;
     for(const a of used){
       if(Math.abs(x-a.x)<(w+a.w)/2+4&&y>a.y-a.h-4&&y-h<a.y+4)next=Math.min(next,a.y-a.h-5)
     }
     if(next===y)break;
     y=next
   }
   if(y<h+3||t.y-y>Math.max(84,H*.18)){el.style.visibility='hidden';continue}
   t.y=y;used.push(t);el.style.visibility='visible';
   el.style.opacity=String(clamp((range-d)/(range*.55),0,1));
   el.style.transform='translate3d('+Math.round(x-w/2)+'px,'+Math.round(y-h)+'px,0)'
 }
}
function launch(r,waiting=false){
 menuJob++;menuPending=false;releaseLook(true);$('view').classList.remove('switching');
 clearInterval(settleTimer);closeDialog();resetKeys();audioInit();
 race=r;race.serial=race.serial||token();savedAt=race.time;
 r.equip(partsFor(r.id));r.season14=true;
 $('boostKey').textContent=profile.keys.nitro==='ShiftLeft'?'Shift':keyName(profile.keys.nitro);
 view.load(r.tr.id,r.id,partsFor(r.id),!!r.free);view.grid(r);
 if(r.free)enterCoast(view,r);
 $('hud').classList.remove('drowned');$('wanted').hidden=true;
 $('hud').classList.toggle('freeTour',!!r.free);$('tourHud').hidden=!r.free;
 $('mapKey').textContent=keyName(profile.keys.atlas);
 prepareTags(r);
 $('field').textContent='/ '+(r.bots.length+1);$('shifts').hidden=!r.manual;
 $('peerName').hidden=!r.online;
 if(r.online)$('peerName').textContent='◆ '+r.bots[0].name+' · '+cars[r.bots[0].id][0];
 $('hud').hidden=false;$('menu').hidden=true;
 count=r.free?0:3;lastCount=4;pending=0;nextFrame=0;state=waiting?'waiting':'race';clock=0;lag=0;
 view.frameCost=0;cameraHUD();lightState();updateHud();drawDrive(false)
}
function resume(){closeDialog();state='race';clock=0;audioInit()}
function pause(){
 if(!['race','waiting'].includes(state))return;
 resetKeys();engine(0,0);
 if(race.free&&state==='race'){
   if(dialog==='atlas'){leaveAtlas();return}
   if(dialog==='quit'){closeDialog();return}
   if(!race.online)state='paused';
   openDialog('quit','Свободная езда','<p>Для дрифта разгонитесь, поверните и удерживайте ручник вместе с газом. Для заднего хода удерживайте тормоз после остановки.</p>'+ (race.online?'<p>Поездка друга продолжается.</p>':''),[['Продолжить',resume],['Открыть карту',()=>{resume();atlasScreen(true)}],['Выйти в меню',leaveMenu]]);return
 }
 if(race.online){
   if(dialog==='quit'){closeDialog();return}
   openDialog('quit','Сетевой заезд','<p>Гонка продолжается. Если вы выйдете, соперник увидит отметку о сходе.</p>',[['Продолжить',closeDialog],['Покинуть заезд',leaveMenu]]);return
 }
 if(state!=='race')return;
 state='paused';checkpoint();
 const help=['gas','brake','hand','reset'].map(k=>'<div class="rank">'+labels[k]+'<b>'+keyName(profile.keys[k])+'</b></div>').join('');
 openDialog('pause','Пауза',help,[['Продолжить',resume],['Заново',()=>{const r=race;forgetRun();launch(new Race(r.tr.id,r.id,r.manual,r.laps))}],['Сохранить и выйти',leaveMenu]])
}
function finish(){
 state='finish';engine(0,0);resetKeys();beep(880);broadcastPose(true);
 const i=race.tr.id,record=!race.legacy&&(!profile.records[i]||race.best<profile.records[i]);
 if(record&&Number.isFinite(race.best))profile.records[i]=race.best;
 if(!race.online)forgetRun();
 save();
 openDialog('finish','Финиш','<div id="careerResult"></div><div id="table"></div><div class="rank">Время гонки <b>'+fmt(race.time)+'</b></div><div class="rank">'+(record?'Новый рекорд круга':'Лучший круг')+' <b>'+fmt(race.best)+'</b></div><div class="rank" id="prize"></div>',
   race.online||race.legacy?[['В меню',leaveMenu]]:[...(race.place===1&&i===profile.unlocked&&i<9?[['Следующий этап',()=>showMenu()]]:[]),['Ещё заезд',()=>{forgetRun();launch(new Race(i,race.id,race.manual,race.laps))}],['В магазин',()=>showMenu(1,shopCar())],['В меню',leaveMenu]]);
 updateResults();
 if(!race.online&&race.bots.some(b=>!b.finish)){
   let sim=race.time;
   settleTimer=setInterval(()=>{
     if(state!=='finish'||race.online||race.bots.every(b=>b.finish)){clearInterval(settleTimer);return}
     for(let j=0;j<20;j++){sim+=1/60;race.ai(1/60,sim)}updateResults()
   },100)
 }
}
function updateResults(){
 if(state!=='finish')return;
 const ranks=race.standings(),table=$('table');
 race.place=ranks.indexOf(race)+1;
 const waiting=race.online&&!race.bots[0].finish&&!race.bots[0].dnf;
 const header=$('dialog').querySelector('h2');
 header.textContent=waiting?'Финиш':race.place===1?'Победа!':race.place+' место';
 table.replaceChildren();
 ranks.forEach((v,i)=>{
   const row=document.createElement('div'),name=document.createElement('span'),when=document.createElement('b');
   row.className='result'+(v===race?' me':'');name.textContent=(v===race?(v.name||'Вы'):v.name)+' · '+cars[v.id][0];
   when.textContent=v.dnf?'Сход':v.finish?fmt(v.finish):'На трассе';
   row.append(String(i+1),name,when);table.append(row)
 });
 if(waiting){
   $('prize').textContent='Ждём финиша соперника…';
   if(!race.basePaid){
     race.basePaid=prizeFor(race.laps,2,2,race.manual,race.tr.id);profile.credits+=race.basePaid;save()
   }
   return
 }
 if(!race.paid){
   race.paid=true;
   if(race.online)race.reward=prizeFor(race.laps,race.place,2,race.manual,race.tr.id);
   if(profile.lastPaid!==race.serial){if(!race.legacy)awardStage(race);profile.credits+=race.reward-(race.basePaid||0);profile.lastPaid=race.serial;save()}
 }
 $('careerResult').innerHTML=(race.newStage?'<b>Открыт этап '+(race.newStage+1)+' · '+circuits[race.newStage].name+'</b>':race.credited&&race.tr.id===9?'<b>Чемпионат пройден!</b>':'')+(race.promoted?'<b>Новый ранг!</b>':'')+rankCard();
 $('prize').innerHTML='Награда <b>+ '+price(race.reward)+' '+coin+'</b>'
}
function cameraHUD(){
 const inCar=profile.high==='seat';
 $('hud').classList.toggle('inside',inCar);
 $('interior').hidden=$('wiperBtn').hidden=!inCar;
 $('cam').setAttribute('title',(inCar?'Из кабины':profile.high?'Сверху':'Сзади')+' · '+keyName(profile.keys.cam));
 $('wiperBtn').title='Дворники · '+keyName(profile.keys.wiper);
 $('wiperBtn').classList.toggle('on',!!race.wiper);
 $('wiperBtn').setAttribute('aria-pressed',!!race.wiper)
}
function switchCam(){
 if(!race||state!=='race'||dialog)return;
 releaseLook(true);view.dialKey=-1;profile.high=profile.high==='seat'?true:profile.high?false:'seat';
 cameraHUD();save()
}
function drawDrive(brake){
 if(race.free)coastDrive(view,race,brake,profile.high);else view.drive(race,brake,profile.high);
 if(profile.high==='seat')drawInterior(view,race,$('interior'),race.time-Math.max(0,count));
 drawTags(race,profile.high)
}
function action(k){
 if(k==='atlas'&&race?.free){if(dialog==='atlas')leaveAtlas();else atlasScreen(true);return}
 if(k==='pause'){if(state==='paused')resume();else pause();return}
 if(state!=='race'||dialog)return;
 if(k==='cam')switchCam();
 if(k==='wiper'&&profile.high==='seat'){race.wiper=!race.wiper;cameraHUD();checkpoint()}
 if(k==='up'||k==='down')shift(k==='up'?1:-1);
 if(k==='reset'&&count<=0&&!race.sunk)race.reset();
 if(k==='lights'||k==='fogs'){race[k]=!race[k];lightState();checkpoint()}
}
$('pauseBtn').onclick=pause;$('cam').onclick=switchCam;
$('wiperBtn').onclick=()=>action('wiper');
$('resetBtn').onclick=()=>action('reset');$('lightBtn').onclick=()=>action('lights');$('fogBtn').onclick=()=>action('fogs');
function shift(d){if(race?.manual&&state==='race'&&count<=0)race.change(d)}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const code=e.code;
 if(dialog==='keys'&&binding){e.preventDefault();if(!e.repeat)assignKey(code);return}
 if(code==='Escape'&&dialog==='atlas'){leaveAtlas();return}
 if(code==='Escape'&&['keys','duel','resume','pilot','locked','admission','storage','motor'].includes(dialog)){shutdown();clearLink();closeDialog();return}
 const k=actionOf(code);
 if(!k||state==='menu'||state==='finish')return;
 e.preventDefault();
 if(['left','right','gas','brake','hand','nitro'].includes(k)){if(!dialog)held[k]=1}
 else if(!e.repeat)action(k)
});
window.addEventListener('keyup',e=>{const k=actionOf(e.code);if(k)held[k]=0});
function background(){stopAudition();if(state==='race'&&!race.online)pause();else resetKeys()}
window.addEventListener('blur',background);document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});
window.addEventListener('pagehide',()=>{checkpoint();shutdown()});
window.addEventListener('hashchange',()=>{if(state==='menu'&&invitation()){shutdown();duelScreen()}});
window.addEventListener('contextmenu',e=>e.preventDefault());
all('[data-key]').forEach(b=>{
 const k=b.dataset.key;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held[k]=1;b.classList.add('pressed')};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{held[k]=0;b.classList.remove('pressed')}
});
all('[data-gear]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();shift(+b.dataset.gear)});
function drawMap(){
 if(race.free){coastMap(race);return}
 const c=$('map').getContext('2d'),tr=race.tr,s=Math.min(372/tr.w,278/tr.h);
 const pt=p=>[215+(p.x-tr.minX-tr.w/2)*s,165+(p.z-tr.minZ-tr.h/2)*s];
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,430,330);c.lineJoin='round';c.beginPath();
 for(let i=0;i<tr.ps.length;i+=6)c.lineTo(...pt(tr.ps[i]));
 c.closePath();c.strokeStyle='#0a0c17cd';c.lineWidth=21;c.stroke();c.lineWidth=9;c.strokeStyle='#fff';c.stroke();
 function dot(o,rad,col){c.beginPath();c.arc(...pt(tr.at(o.s)),rad,0,tau);c.fillStyle=col;c.fill();c.lineWidth=4;c.strokeStyle='#121826';c.stroke()}
 race.bots.forEach(o=>{if(!o.dnf)dot(o,o.remote?14:9,o.remote?'#35edff':'#ffcb41')});dot(race,16,'#ff1631')
}
function drawDial(){
 const c=$('dial').getContext('2d');
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,500,310);glow(c,250,222,228,'#040a16f4');
 for(let i=0;i<36;i++){
   let t=Math.PI*.88+i*.108;
   c.beginPath();c.arc(250,237,203,t,t+.087);c.lineWidth=i%3?16:23;
   c.strokeStyle=i/36>race.rpm?'#ebf3ff60':i>28?'#ff223d':'#fff';c.stroke()
 }
}
function updateHud(){
 const r=race,manual=r.manual,shiftUp=manual&&r.rpm>.948&&r.gear<8;
 const tank=r.nitro/r.cfg.tank;
 $('tank').style.transform='scaleX('+tank+')';
 $('nitro').classList.toggle('cooling',!r.boosting&&r.cooldown>0);
 $('hud').classList.toggle('boosting',r.boosting);
 $('speed').textContent=Math.round(r.v*3.6);$('position').textContent=r.place;$('time').textContent=fmt(r.time);$('lap').textContent=r.lap+' / '+r.laps;
 $('gearNum').textContent=(manual?'M':'A')+r.gear;
 const label=count>0?String(Math.ceil(count)):r.time<.79?'СТАРТ':'';
 if($('signal').textContent!==label)$('signal').textContent=label;
 let hint='';
 if(r.stuck||Math.abs(r.angle)>1.45)hint='Вернуться на трассу  ↻  '+keyName(profile.keys.reset);
 else if(r.hazard)hint=({mud:'Грязь',ice:'Гололёд',water:'Лужа'})[r.hazard]+' · скользко';
 else if(r.tr.fog>.02&&!r.fogs&&(count>0||r.time<5))hint='Включите противотуманки  '+keyName(profile.keys.fogs);
 else if(r.tr.id===6&&!r.lights&&(count>0||r.time<5))hint='Включите фары  '+keyName(profile.keys.lights);
 else if(profile.high==='seat'&&r.tr.precip>0&&!r.wiper&&r.time>4&&r.time<9)hint='Дворники  '+keyName(profile.keys.wiper);
 else if(count>0||r.time>1&&r.v<1)hint=matchMedia('(pointer:coarse)').matches?'Удерживайте газ':'Газ  '+keyName(profile.keys.gas)+'   ·   Руль  '+keyName(profile.keys.left)+' / '+keyName(profile.keys.right);
 else if(shiftUp)hint='Повысьте передачу  +';
 else if(manual&&r.gear>1&&r.rpm<.52)hint='Понизьте передачу  −';
 else if(Math.abs(r.x)>7.55)hint='Вернитесь на трассу';
 else if(r.lastLap&&r.time-r.lapStart<2.8)hint=(r.lap===r.laps?'Последний круг':'Круг '+r.lap)+'  ·  '+fmt(r.lastLap);
 else if(r.v>r.tr.limit(r.s+27)*1.25)hint=r.tr.curve(r.s+27)>0?'Тормозите   →':'←   Тормозите';
 if($('hint').textContent!==hint)$('hint').textContent=hint;
 for(let b of all('[data-key]'))b.classList.toggle('pressed',!!held[b.dataset.key]);
 if(view.mapTime==null||r.time-view.mapTime>.033||r.time<=view.mapTime){drawMap();view.mapTime=r.time}
 if(profile.high!=='seat'&&(view.dialKey!==r.gear*1000+Math.round(r.v*3.6)||!r.time)){drawDial();view.dialKey=r.gear*1000+Math.round(r.v*3.6)}
 if(r.free)coastHud(r);
 weatherFX(r)
}
// Budget only drawing. Fixed-step physics, network traffic, timers and
// saves run at the same cadence even on a 24 FPS presentation budget.
let lag=0,nextFrame=0;
function due(now){
 if(!profile.fps)return true;
 const step=1000/profile.fps;
 if(now+.3<nextFrame)return false;
 nextFrame=(nextFrame&&now-nextFrame<step?nextFrame:now)+step;
 return true
}
function frame(now){
 requestAnimationFrame(frame);
 const present=due(now);
 if(menuPending&&state==='menu')return;
 if(state==='race'&&present)orbitStep(now);
 const film=state==='menu'&&view?.hasFilm;
 if(present&&film&&!dialog&&!document.hidden&&view instanceof LiteView&&now-(view.lastFilm||0)>65){
   view.lastFilm=now;view.menu(angle,true)
 }
 if(present&&state==='menu'&&!dialog&&!document.hidden&&view instanceof View&&(film||view.tr.precip||view.tr.fog>.009||view.world.userData.stands.some(g=>g.visible))){
   const elapsed=now-(view.lastPreview||now);
   if(elapsed>0&&elapsed<32)return;
   view.previewBudget=elapsed>24?.55:1;
   view.lastPreview=now;view.world.userData.advance(now*.001,null,null,view.previewBudget||1);view.render()
 }
 if(state!=='race')return;
 const delta=clock?Math.max(0,(now-clock)/1000):0;clock=now;
 // Keep the 4K cockpit independent of the racing background. The default
 // mode recovers detail with headroom. Explicit fixed resolutions stay fixed.
 const adaptive=profile.renderMode==='auto'||profile.renderMode==='4k'&&!profile.fixedGraphics;
 if(delta>0&&delta<1&&count<2.8){
   view.frameCost=mix(view.frameCost||delta,delta,.15);
   const target=view.frameCost>.022?-1:view.frameCost<.014?1:0;
   lag=target===0?0:Math.sign(lag)===target?lag+target:target;
   if(lag<=-8||lag>=80){
     const old=view.quality;
     const min=view instanceof View?.55:.39;
     view.quality=clamp(old*(lag>0?1.095:view.frameCost>.055?.68:.88),min,1);
     if(adaptive&&old!==view.quality)view.size(true);
     lag=0
   }
 }
 const dt=Math.min(.5,delta),gas=!!held.gas,brake=!!held.brake;
 if(count>0){
   count=room?.start?clamp((room.start-Date.now())/1000,0,3):Math.max(0,count-delta);
   if(lastCount!==Math.ceil(count)){lastCount=Math.ceil(count);beep(count>0?475:990)}
   if(count>0){
     if(!present)return;
     engine(gas?.57:race.rpm,gas);
     $('signal').textContent=String(Math.ceil(count));drawDrive(false);return
   }
 }
 if(race.online){
   if(room?.start){
     const gap=(Date.now()-room.start)/1000-race.time;
     if(gap>.5)race.time+=gap-.5;
     pending=clamp(gap,0,.5)
   }else pending+=dt
 }else pending+=dt;
 while(pending>=1/120){if(race.online)smoothRemote(1/120);race.tick(1/120,gas,brake,(held.right||0)-(held.left||0),!!held.hand,!!held.nitro);pending-=1/120}
 if(race.online)broadcastPose();
 else if(race.time-savedAt>2){checkpoint();savedAt=race.time}
 if(!present&&!race.finished)return;
 engine(race.free&&(dialog||race.sunk)?0:race.rpm,gas||race.boosting);updateHud();drawDrive(brake);
 if(race.finished)finish()
}
window.addEventListener('resize',()=>{if(!view)return;if(state==='menu'){if(!menuPending)view.menu(angle)}else{view.size(true);drawDrive(false);weatherFX(race)}});
function boot(){
 const el=$('view');
 try{view=new View(el);setMode(profile.manual);audioIcons();showMenu()}
 catch(error){
  console.warn('Using canvas renderer',error);
  const c=document.createElement('canvas');el.replaceWith(c);c.id='view';
  view=new LiteView(c);setMode(profile.manual);audioIcons();showMenu()
 }
 $('loading').hidden=true;requestAnimationFrame(frame);if(typeof warmAtlas==='function')warmAtlas();save();if(invitation())duelScreen()
}
document.fonts.ready.then(()=>typeof platformStart==='function'?platformStart(boot):boot())
