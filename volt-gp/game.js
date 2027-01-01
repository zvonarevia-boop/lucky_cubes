'use strict';
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)],icon=(s,cl='')=>'<svg class="'+cl+'"><use href="#'+s+'"/></svg>';
const coin='<i class="coin"></i>',price=n=>n.toLocaleString('ru-RU'),key='voltgp.save.v1';
function fmt(s){let ms=Math.floor(s*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
const defaults={gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',hand:'Space',down:'KeyQ',up:'KeyE',lights:'KeyL',fogs:'KeyF',reset:'KeyR',cam:'KeyC',wiper:'KeyV',pause:'Escape'};
const labels={gas:'Газ',brake:'Тормоз',left:'Налево',right:'Направо',hand:'Ручник',down:'Передача −',up:'Передача +',lights:'Фары',fogs:'Туманки',reset:'На трассу',cam:'Камера',wiper:'Дворники',pause:'Пауза'};
const limits=[0,24,30,40,45,60,75,90,100,120,144,165,240];
const profile={fps:0,track:0,car:8,credits:0,own:[],fresh12:true,records:[],manual:false,audio:true,high:false,laps:2,keys:{...defaults},nick:''};
const resumeKey='voltgp.solo.v3';
// The free starting car is always available, never recorded as a purchase.
const availableCars=()=>[8,...profile.own];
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
   if(d&&circuits[d.track]&&availableCars().includes(d.id)&&Array.isArray(d.bots)&&d.bots.length===7&&d.serial!==profile.lastPaid)resumeData=d
 }
}catch{}
// Only change an existing graphics preference once on upgrade. Preserve bindings.
if(!profile.ultra){profile.renderMode='4k';profile.ultra=true}
if(!profile.keys.wiper)profile.keys.wiper=['KeyV','KeyB','KeyN',...Array.from({length:26},(_,j)=>'Key'+String.fromCharCode(65+j))].find(code=>!Object.values(profile.keys).includes(code));

const save=()=>{try{localStorage.setItem(key,JSON.stringify(profile))}catch{}};
const lapLabel=n=>n+(n===5?' кругов':' круга');
const shop=selectable.slice().sort((a,b)=>cars[a][7]-cars[b][7]);
const shopCar=()=>shop.find(i=>i!==8&&!profile.own.includes(i))??profile.car;
function forgetRun(){resumeData=null;try{localStorage.removeItem(resumeKey)}catch{}}
function checkpoint(){
 if(!race||race.online||race.finished||!['race','paused'].includes(state)||race.time<.01)return;
 const {tr,cfg,...data}=race;data.track=tr.id;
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
 $('less').disabled=profile.laps===2;$('more').disabled=profile.laps===5;
 $('stats').innerHTML=[['road',(circuits[profile.track].L/1000).toFixed(2).replace('.',',')+' км'],['flag',lapLabel(profile.laps)],['users','8 пилотов']].map(([ic,v])=>'<span>'+icon(ic)+v+'</span>').join('')
}
$('less').onclick=()=>changeLaps(-1);$('more').onclick=()=>changeLaps(1);
$('lobby').onclick=()=>duelScreen();
let view,tab=0,chosen=profile.car,state='menu',race,clock,count,lastCount,pending=0,angle=0,held={},dialog='';
const thumbs=circuits.map((_,i)=>panorama(i,true));
function route(i){
 const tr=circuits[i],unit=Math.min(106/tr.w,68/tr.h);
 let ps=tr.ps.filter((p,j)=>j%8===0).map(p=>[(60+(p.x-tr.minX-tr.w/2)*unit).toFixed(1),(40+(p.z-tr.minZ-tr.h/2)*unit).toFixed(1)]);
 return '<svg class="path" viewBox="0 0 120 80"><path d="M'+ps.join(' L')+'Z"/><circle fill="#ff2136" stroke-width="1.5" cx="'+ps[0][0]+'" cy="'+ps[0][1]+'" r="4.3"/></svg>'
}
const routes=circuits.map((_,i)=>route(i));
function setMode(manual){
 profile.manual=manual;save();
 all('[data-mode]').forEach((el,i)=>{el.classList.toggle('active',!!i===manual);el.setAttribute('aria-pressed',!!i===manual)});
 $('shifts').hidden=!manual
}
function showMenu(t=0,id=profile.car){
 clearInterval(settleTimer);closeDialog();state='menu';tab=t;chosen=id;angle=0;resetKeys();engine(0,0);
 if(view.seatRig){view.seatRig.base.remove?.();view.seatRig.visor?.remove?.();view.seatRig=null;$('interior').width=1;$('interior').height=1}
 $('hud').hidden=true;$('menu').hidden=false;
 $('raceInfo').hidden=!!t;$('carInfo').hidden=$('spin').hidden=!t;
 all('[data-tab]').forEach((el,i)=>el.classList.toggle('active',i===t));
 const tr=circuits[profile.track],item=$('items'),cur=$('current'),cta=$('go');
 $('pilotName').textContent=profile.nick||'Мой ник';
 $('balance').textContent=price(profile.credits);cta.disabled=false;cur.disabled=false;
 $('caption').textContent=t?'Выбор болида':'Выбор трассы';
 item.replaceChildren();
 if(!t){
   $('nation').className=tr.flag;$('country').textContent=tr.country;$('name').textContent=tr.name;
   $('country').innerHTML=tr.country+' <span id="weather">'+tr.weather+'</span>';
   $('name').classList.toggle('long',tr.name.length>6);drawLaps();
   const rec=profile.records[profile.track];$('best').textContent=rec?'Рекорд круга  '+fmt(rec):'';
   cur.innerHTML='<span>Болид</span> <b>'+cars[id][0]+'</b>'+icon('chev');
   cur.onclick=()=>showMenu(1);
   cta.innerHTML='<span>На старт</span>'+icon('double');cta.onclick=start;
   choosePage(circuits.map((_,i)=>i),3,profile.track,i=>{profile.track=i;save();showMenu()}).forEach(i=>{
     const v=circuits[i];
     const btn=document.createElement('button'),active=profile.track===i;
     btn.className='card'+(active?' active':'');btn.setAttribute('aria-pressed',active);
     btn.innerHTML='<i class="'+v.flag+'"></i>'+routes[i]+'<strong>'+v.name+'</strong>'+(active?icon('check','yes'):'');
     btn.prepend(thumbs[i]);btn.onclick=()=>{profile.track=i;save();showMenu()};item.append(btn);
   });
 }else{
   const car=cars[id],owned=id===8||profile.own.includes(id);
   $('carInfo').innerHTML='<div class="over line">'+(id===8?'Стартовый болид':owned?'Куплен':'Магазин')+'  /  № '+car[3]+'</div><h1>'+car[0]+'</h1>'+
    [['Скорость',car[4]+' км/ч',car[4]/385],['0–100 км/ч',(29.7/car[5]).toFixed(2).replace('.',',')+' с',car[5]/16.5],['Управляемость',Math.round(car[6]*80)+'%',car[6]*.8]].map(([key,v,p])=>'<div class="spec">'+key+'<b>'+v+'</b></div><div class="meter"><div style="width:'+p*100+'%"></div></div>').join('');
   let ids=choosePage(shop,3,id,i=>showMenu(t,i));
   ids.forEach(i=>{
     const btn=document.createElement('button'),c=cars[i],bought=profile.own.includes(i);
     btn.className='card livery'+(i===id?' active':'');btn.style.setProperty('--paint',c[1]);
     btn.innerHTML='<strong>'+c[0]+'</strong><span>'+(i===8?((profile.car===8?icon('check'):'')+'Стартовый'):bought?icon('check')+(profile.car===i?'Выбран':'Куплен'):coin+price(c[7]))+'</span>';
     btn.onclick=()=>showMenu(t,i);item.append(btn)
   });
   cur.innerHTML='К трассам'+icon('chev');
   cur.onclick=()=>showMenu();
   if(owned){
     cta.innerHTML='<span>'+(profile.car===id?'На старт':'Выбрать')+'</span>'+icon('double');
     cta.onclick=profile.car===id?start:()=>{profile.car=id;save();showMenu()}
   }else if(profile.credits>=car[7]){
     cta.innerHTML='<span>Купить</span>'+coin+price(car[7]);
     cta.onclick=()=>{
       if(id===8||profile.credits<car[7]||profile.own.includes(id))return;
       profile.own.push(id);profile.car=id;profile.credits-=car[7];save();showMenu(1,id)
     }
   }else{
     cta.disabled=true;cta.innerHTML='Не хватает '+coin+price(car[7]-profile.credits)
   }
 }
 view.load(profile.track,id);view.menu()
}
all('[data-tab]').forEach((el,i)=>el.onclick=()=>showMenu(i,i===1?shopCar():profile.car));
all('[data-mode]').forEach((el,i)=>el.onclick=()=>setMode(!!i));
let spinX,spinFrame=false;
$('spin').onpointerdown=e=>{spinX=e.clientX;$('spin').setPointerCapture(e.pointerId)};
$('spin').onpointermove=e=>{if($('spin').hasPointerCapture(e.pointerId)){angle+=(e.clientX-spinX)*.013;spinX=e.clientX;
 if(!spinFrame){spinFrame=true;requestAnimationFrame(()=>{spinFrame=false;if(state==='menu'&&tab)view.menu(angle)})}}};
function openDialog(kind,title,html,actions){
 dialog=kind;$('overlay').hidden=false;
 $('dialog').innerHTML='<h2>'+title+'</h2>'+html;
 actions.forEach(([label,action],i)=>{
  let b=document.createElement('button');b.className=i?'secondary':'primary';b.textContent=label;b.onclick=action;$('dialog').append(b)
 });
 $('dialog').scrollTop=0
}
function closeDialog(){binding='';dialog='';$('overlay').hidden=true}
const keyName=key=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Пробел',Escape:'Esc',ShiftLeft:'Лев. Shift',ShiftRight:'Пр. Shift'})[key]||key.replace(/^(Key|Digit)/,'');
let binding='';
function setupKeys(){
 binding='';
 const items=Object.keys(defaults).map(k=>'<label>'+labels[k]+'<button class="bind" data-bind="'+k+'">'+keyName(profile.keys[k])+'</button></label>').join('');
 openDialog('keys','Настройки','<label class="quality">Разрешение графики<select id="quality"><option value="4k">4K · 3840 × 2160</option><option value="auto">Авто · до 4K</option><option value="2k">2K · 2560 × 1440</option><option value="hd">Full HD · 1920 × 1080</option></select></label><label class="quality">Лимит FPS<select id="fpsLimit">'+limits.map(n=>'<option value="'+n+'">'+(n?n+' FPS':'Без ограничения')+'</option>').join('')+'</select></label><p id="resolution"></p><h3>Управление</h3><p id="keyTip">Нажмите кнопку с клавишей и выберите новую. Стрелки тоже работают. Настройки сохраняются автоматически.</p><div class="keys">'+items+'</div><p>Кнопка камеры переключает вид сзади, из кабины и сверху. В кабине доступны дворники. Поворачивайте сами. Перед виражами тормозите, на мокром покрытии отпускайте газ. В тумане включите жёлтый свет. На телефоне удерживайте стрелку и педаль одновременно.</p>',[['Готово',closeDialog],['Стандартные клавиши',()=>{profile.keys={...defaults};save();setupKeys()}]]);
 const fps=$('fpsLimit');fps.value=String(profile.fps);
 fps.onchange=()=>{profile.fps=Number(fps.value);nextFrame=0;save()};
 const menu=$('quality');menu.value=profile.renderMode||'4k';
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
 return Object.keys(defaults).find(k=>profile.keys[k]===code)||({ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',Equal:'up',Minus:'down',KeyP:'pause'})[code]
}
$('fullscreen').hidden=!document.fullscreenEnabled;
$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
function audioIcons(){all('.sound').forEach(el=>{el.innerHTML=icon(profile.audio?'audio':'mute');el.setAttribute('aria-pressed',profile.audio)})}
let ac,volume,osc=[];
function audioInit(){
 if(!profile.audio)return;
 try{
  if(ac){ac.resume();return}
  ac=new (window.AudioContext||window.webkitAudioContext)();
  volume=ac.createGain();volume.gain.value=0;
  let filter=ac.createBiquadFilter();filter.frequency.value=1380;filter.Q.value=1;
  volume.connect(filter);filter.connect(ac.destination);
  for(const [type,gain] of [['sawtooth',.8],['triangle',.65],['sawtooth',.22]]){
   let o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=gain;o.connect(g);g.connect(volume);o.start();osc.push(o)
  }
 }catch{}
}
function engine(rpm,gas){
 if(!ac||!volume)return;
 const t=ac.currentTime;
 volume.gain.setTargetAtTime(profile.audio&&rpm?(gas?.068:.03):0,t,.04);
 osc.forEach((o,i)=>o.frequency.setTargetAtTime((40+rpm*257)*[1,2.01,3.98][i],t,.045))
}
function beep(f){
 if(!ac||!profile.audio)return;
 const g=ac.createGain(),o=ac.createOscillator();o.frequency.value=f;
 o.connect(g);g.connect(ac.destination);g.gain.value=.105;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.32);o.start();o.stop(ac.currentTime+.33)
}
all('.sound').forEach(b=>b.onclick=()=>{profile.audio=!profile.audio;audioInit();audioIcons();save();engine(0,0);if(profile.audio)beep(750)});
function resetKeys(){held={};all('.pressed').forEach(b=>b.classList.remove('pressed'))}
let savedAt=0,settleTimer=null;
function leaveMenu(){
 shutdown();clearLink();clearInterval(settleTimer);showMenu()
}
function start(){
 if(resumeData){
   const d=resumeData;
   openDialog('resume','Сохранённый заезд','<p>'+circuits[d.track].name+' · '+cars[d.id][0]+' · круг '+d.lap+' из '+d.laps+' · '+fmt(d.time)+'</p>',[
     ['Продолжить',()=>{const r=new Race(d.track,d.id,d.manual,d.laps);Object.assign(r,d);r.best=d.best??Infinity;launch(r)}],
     ['Начать новый заезд',()=>{forgetRun();start()}],['Назад',closeDialog]
   ]);return
 }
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
 openDialog('pilot','Ник пилота','<div class="form"><label>Ваш ник<input id="pilotInput" maxlength="16" placeholder="Пилот" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></div><p id="nickHint">До 16 символов. Ник виден над болидом и в лобби.</p>',[['Сохранить',accept],['Отмена',closeDialog]]);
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
   el.textContent=o.name;el.style.setProperty('--team',cars[o.id][1]);root.append(el);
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
     const delta=me?0:raceGap(o,r);
     if(!me&&(delta<=(inside?-180:-30)||delta>=295)){el.style.visibility='hidden';continue}
     const p=r.tr.at(o.s,o.x);
     anchor.set(p.x,1.35,p.z);
     d=anchor.distanceTo(cam.position);
     anchor.project(cam);
     if(anchor.z>1||anchor.z< -1){el.style.visibility='hidden';continue}
     x=(.5+.5*anchor.x)*W;y=(.5-.5*anchor.y)*H
   }else if(view.tagPoint){
     const p=view.tagPoint(o,me);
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
 clearInterval(settleTimer);closeDialog();resetKeys();audioInit();
 race=r;race.serial=race.serial||token();savedAt=race.time;
 view.load(r.tr.id,r.id);view.grid(r);prepareTags(r);
 $('field').textContent='/ '+(r.bots.length+1);$('shifts').hidden=!r.manual;
 $('peerName').hidden=!r.online;
 if(r.online)$('peerName').textContent='◆ '+r.bots[0].name+' · '+cars[r.bots[0].id][0];
 $('hud').hidden=false;$('menu').hidden=true;
 count=3;lastCount=4;pending=0;nextFrame=0;state=waiting?'waiting':'race';clock=0;lag=0;
 view.frameCost=0;cameraHUD();lightState();updateHud();drawDrive(false)
}
function resume(){closeDialog();state='race';clock=0;audioInit()}
function pause(){
 if(!['race','waiting'].includes(state))return;
 resetKeys();engine(0,0);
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
 const i=race.tr.id,record=!profile.records[i]||race.best<profile.records[i];
 if(record)profile.records[i]=race.best;
 if(!race.online)forgetRun();
 save();
 openDialog('finish','Финиш','<div id="table"></div><div class="rank">Время гонки <b>'+fmt(race.time)+'</b></div><div class="rank">'+(record?'Новый рекорд круга':'Лучший круг')+' <b>'+fmt(race.best)+'</b></div><div class="rank" id="prize"></div>',
   race.online?[['В меню',leaveMenu]]:[['Ещё заезд',()=>{forgetRun();launch(new Race(i,race.id,race.manual,race.laps))}],['В магазин',()=>showMenu(1,shopCar())],['В меню',leaveMenu]]);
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
     race.basePaid=prizeFor(race.laps,2,2,race.manual);profile.credits+=race.basePaid;save()
   }
   return
 }
 if(!race.paid){
   race.paid=true;
   if(race.online)race.reward=prizeFor(race.laps,race.place,2,race.manual);
   if(profile.lastPaid!==race.serial){profile.credits+=race.reward-(race.basePaid||0);profile.lastPaid=race.serial;save()}
 }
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
 view.dialKey=-1;profile.high=profile.high==='seat'?true:profile.high?false:'seat';
 cameraHUD();save()
}
function drawDrive(brake){
 view.drive(race,brake,profile.high);
 if(profile.high==='seat')drawInterior(view,race,$('interior'),race.time-Math.max(0,count));
 drawTags(race,profile.high)
}
function action(k){
 if(k==='pause'){if(state==='paused')resume();else pause();return}
 if(state!=='race'||dialog)return;
 if(k==='cam')switchCam();
 if(k==='wiper'&&profile.high==='seat'){race.wiper=!race.wiper;cameraHUD();checkpoint()}
 if(k==='up'||k==='down')shift(k==='up'?1:-1);
 if(k==='reset'&&count<=0)race.reset();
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
 if(code==='Escape'&&['keys','duel','resume','pilot'].includes(dialog)){shutdown();clearLink();closeDialog();return}
 const k=actionOf(code);
 if(!k||state==='menu'||state==='finish')return;
 e.preventDefault();
 if(['left','right','gas','brake','hand'].includes(k)){if(!dialog)held[k]=1}
 else if(!e.repeat)action(k)
});
window.addEventListener('keyup',e=>{const k=actionOf(e.code);if(k)held[k]=0});
function background(){if(state==='race'&&!race.online)pause();else resetKeys()}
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
 if(present&&state==='menu'&&!dialog&&!document.hidden&&view instanceof View&&(view.tr.precip||view.tr.fog>.009||view.world.userData.stands.some(g=>g.visible))){
   const elapsed=now-(view.lastPreview||now);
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
 while(pending>=1/120){if(race.online)smoothRemote(1/120);race.tick(1/120,gas,brake,(held.right||0)-(held.left||0),!!held.hand);pending-=1/120}
 if(race.online)broadcastPose();
 else if(race.time-savedAt>2){checkpoint();savedAt=race.time}
 if(!present&&!race.finished)return;
 engine(race.rpm,gas);updateHud();drawDrive(brake);
 if(race.finished)finish()
}
window.addEventListener('resize',()=>{if(!view)return;if(state==='menu')view.menu(angle);else{view.size(true);drawDrive(false);weatherFX(race)}});
function boot(){
 const el=$('view');
 try{view=new View(el);setMode(profile.manual);audioIcons();showMenu()}
 catch(error){
  console.warn('Using canvas renderer',error);
  const c=document.createElement('canvas');el.replaceWith(c);c.id='view';
  view=new LiteView(c);setMode(profile.manual);audioIcons();showMenu()
 }
 $('loading').hidden=true;requestAnimationFrame(frame);save();if(invitation())duelScreen()
}
document.fonts.ready.then(boot)
