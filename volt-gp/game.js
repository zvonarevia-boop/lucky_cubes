'use strict';
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)],icon=(s,cl='')=>'<svg class="'+cl+'"><use href="#'+s+'"/></svg>';
const coin='<i class="coin"></i>',price=n=>n.toLocaleString('ru-RU'),key='voltgp.save.v1';
function fmt(s){let ms=Math.floor(s*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
const profile={track:0,car:0,credits:0,own:[0,1],records:[],manual:false,audio:true,high:false};
try{Object.assign(profile,JSON.parse(localStorage.getItem(key)))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(profile))}catch{}};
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
 closeDialog();state='menu';tab=t;chosen=id;angle=0;resetKeys();engine(0,0);
 $('hud').hidden=true;$('menu').hidden=false;
 $('raceInfo').hidden=!!t;$('carInfo').hidden=$('spin').hidden=!t;
 all('[data-tab]').forEach((el,i)=>el.classList.toggle('active',i===t));
 const tr=circuits[profile.track],item=$('items'),cur=$('current'),cta=$('go');
 $('balance').textContent=price(profile.credits);cta.disabled=false;cur.disabled=false;
 $('caption').textContent=['Выбор трассы','Мои болиды','Купить болид'][t];
 item.replaceChildren();
 if(!t){
   $('nation').className=tr.flag;$('country').textContent=tr.country;$('name').textContent=tr.name;
   $('stats').innerHTML=[['road',(tr.L/1000).toFixed(2).replace('.',',')+' км'],['flag',laps+' круга'],['users','8 пилотов']].map(([ic,v])=>'<span>'+icon(ic)+v+'</span>').join('');
   const rec=profile.records[profile.track];$('best').textContent=rec?'Рекорд круга  '+fmt(rec):'';
   cur.innerHTML='<span>Болид</span> <b>'+cars[id][0]+'</b>'+icon('chev');
   cur.onclick=()=>showMenu(1);
   cta.innerHTML='<span>На старт</span>'+icon('double');cta.onclick=start;
   circuits.forEach((v,i)=>{
     const btn=document.createElement('button'),active=profile.track===i;
     btn.className='card'+(active?' active':'');btn.setAttribute('aria-pressed',active);
     btn.innerHTML='<i class="'+v.flag+'"></i>'+routes[i]+'<strong>'+v.name+'</strong>'+(active?icon('check','yes'):'');
     btn.prepend(thumbs[i]);btn.onclick=()=>{profile.track=i;save();showMenu()};item.append(btn);
   });
 }else{
   const car=cars[id],owned=profile.own.includes(id);
   $('carInfo').innerHTML='<div class="over line">'+(owned?'В гараже':'Магазин')+'  /  № '+car[3]+'</div><h1>'+car[0]+'</h1>'+
    [['Скорость',car[4]+' км/ч',car[4]/365],['0–100 км/ч',(29.7/car[5]).toFixed(2).replace('.',',')+' с',car[5]/16.5],['Управляемость',Math.round(car[6]*80)+'%',car[6]*.8]].map(([key,v,p])=>'<div class="spec">'+key+'<b>'+v+'</b></div><div class="meter"><div style="width:'+p*100+'%"></div></div>').join('');
   let ids=t===1?profile.own:[2,3,4,5];
   ids.forEach(i=>{
     const btn=document.createElement('button'),c=cars[i],bought=profile.own.includes(i);
     btn.className='card livery'+(i===id?' active':'');btn.style.setProperty('--paint',c[1]);
     btn.innerHTML='<strong>'+c[0]+'</strong><span>'+(bought?icon('check')+(profile.car===i?'Выбран':'В гараже'):coin+price(c[7]))+'</span>';
     btn.onclick=()=>showMenu(t,i);item.append(btn)
   });
   cur.innerHTML=t===1?'Магазин'+icon('chev'):'В гараж'+icon('chev');
   cur.onclick=()=>showMenu(t===1?2:1,t===1?2:profile.car);
   if(owned){
     cta.innerHTML='<span>'+(profile.car===id?'К гонке':'Выбрать')+'</span>'+icon('double');
     cta.onclick=()=>{profile.car=id;save();showMenu()}
   }else if(profile.credits>=car[7]){
     cta.innerHTML='<span>Купить</span>'+coin+price(car[7]);
     cta.onclick=()=>{
       if(profile.credits<car[7]||profile.own.includes(id))return;
       profile.own.push(id);profile.car=id;profile.credits-=car[7];save();showMenu(1,id)
     }
   }else{
     cta.disabled=true;cta.innerHTML='Не хватает '+coin+price(car[7]-profile.credits)
   }
 }
 view.load(profile.track,id);view.menu()
}
all('[data-tab]').forEach((el,i)=>el.onclick=()=>showMenu(i,i===2?2:profile.car));
all('[data-mode]').forEach((el,i)=>el.onclick=()=>setMode(!!i));
let spinX;
$('spin').onpointerdown=e=>{spinX=e.clientX;$('spin').setPointerCapture(e.pointerId)};
$('spin').onpointermove=e=>{if($('spin').hasPointerCapture(e.pointerId)){angle+=(e.clientX-spinX)*.013;spinX=e.clientX;view.menu(angle)}};
function openDialog(kind,title,html,actions){
 dialog=kind;$('overlay').hidden=false;
 $('dialog').innerHTML='<h2>'+title+'</h2>'+html;
 actions.forEach(([label,action],i)=>{
  let b=document.createElement('button');b.className=i?'secondary':'primary';b.textContent=label;b.onclick=action;$('dialog').append(b)
 });
 $('dialog').scrollTop=0
}
function closeDialog(){dialog='';$('overlay').hidden=true}
const help='<div class="rank">Газ и тормоз <b>W / S · ↑ / ↓</b></div><div class="rank">Повороты <b>A / D · ← / →</b></div><div class="rank">Передача вниз / вверх <b>Q / E</b></div><div class="rank">Камера / пауза <b>C / Esc</b></div>';
$('tips').onclick=()=>openDialog('help','Управление',help+'<p>На телефоне удерживайте педали справа и стрелки слева. Для ручной коробки используйте − и +. Помощник направляет болид вдоль трассы. Подруливайте внутрь поворота и сбрасывайте скорость перед виражом.</p><p>Финишируйте, чтобы получить от 450 до 1 350 монет. За ручную коробку ещё 150. Прогресс хранится в этом браузере.</p>',[['Понятно',closeDialog]]);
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
function start(){
 closeDialog();resetKeys();audioInit();
 race=new Race(profile.track,profile.car,profile.manual);
 view.grid(race);
 $('hud').hidden=false;$('menu').hidden=true;
 count=3;lastCount=4;pending=0;state='race';clock=0;lag=0;
 updateHud();view.drive(race,false,profile.high)
}
function resume(){closeDialog();state='race';clock=0;audioInit()}
function pause(){
 if(state!=='race')return;
 state='paused';engine(0,0);resetKeys();
 openDialog('pause','Пауза',help,[['Продолжить',resume],['Заново',start],['В меню',()=>showMenu()]])
}
function finish(){
 state='finished';engine(0,0);resetKeys();beep(880);
 const i=profile.track,record=!profile.records[i]||race.best<profile.records[i];
 if(record)profile.records[i]=race.best;
 profile.credits+=race.reward;save();
 openDialog('finish',race.place===1?'Победа!':race.place+' место',
   '<div class="rank">Время гонки <b>'+fmt(race.time)+'</b></div><div class="rank">'+(record?'Новый рекорд круга':'Лучший круг')+' <b>'+fmt(race.best)+'</b></div><div class="rank">Награда <b>+ '+price(race.reward)+' '+coin+'</b></div><div class="rank">Баланс <b>'+price(profile.credits)+' '+coin+'</b></div>',
   [['Ещё заезд',start],['В магазин',()=>showMenu(2,[2,3,4,5].find(i=>!profile.own.includes(i))||2)],['В меню',()=>showMenu()]])
}
function switchCam(){profile.high=!profile.high;save()}
$('pauseBtn').onclick=pause;$('cam').onclick=switchCam;
const codes={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
function shift(d){if(profile.manual&&state==='race'&&count<=0)race.change(d)}
window.addEventListener('keydown',e=>{
 const k=e.code;
 if(k==='Escape'&&!e.repeat){if(dialog==='help')closeDialog();else if(state==='paused')resume();else pause();return}
 if(state!=='race')return;
 if(codes[k]){e.preventDefault();held[codes[k]]=1}
 if(!e.repeat){if(k==='KeyE'||k==='Equal')shift(1);if(k==='KeyQ'||k==='Minus')shift(-1);if(k==='KeyC')switchCam();if(k==='KeyP')pause()}
});
window.addEventListener('keyup',e=>{if(codes[e.code])held[codes[e.code]]=0});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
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
 c.clearRect(0,0,430,330);c.lineJoin='round';c.beginPath();
 for(let i=0;i<tr.ps.length;i+=6)c.lineTo(...pt(tr.ps[i]));
 c.closePath();c.strokeStyle='#0a0c17cd';c.lineWidth=21;c.stroke();c.lineWidth=9;c.strokeStyle='#fff';c.stroke();
 function dot(o,rad,col){c.beginPath();c.arc(...pt(tr.at(o.s)),rad,0,tau);c.fillStyle=col;c.fill();c.lineWidth=4;c.strokeStyle='#121826';c.stroke()}
 race.bots.forEach(o=>dot(o,9,'#ffcb41'));dot(race,16,'#ff1631')
}
function drawDial(){
 const c=$('dial').getContext('2d');
 c.clearRect(0,0,500,310);glow(c,250,222,228,'#040a16f4');
 for(let i=0;i<36;i++){
   let t=Math.PI*.88+i*.108;
   c.beginPath();c.arc(250,237,203,t,t+.087);c.lineWidth=i%3?16:23;
   c.strokeStyle=i/36>race.rpm?'#ebf3ff60':i>28?'#ff223d':'#fff';c.stroke()
 }
}
function updateHud(){
 const r=race,manual=r.manual,shiftUp=manual&&r.rpm>.948&&r.gear<8;
 $('speed').textContent=Math.round(r.v*3.6);$('position').textContent=r.place;$('time').textContent=fmt(r.time);$('lap').textContent=r.lap+' / '+laps;
 $('gearNum').textContent=(manual?'M':'A')+r.gear;
 const label=count>0?String(Math.ceil(count)):r.time<.79?'СТАРТ':'';
 if($('signal').textContent!==label)$('signal').textContent=label;
 let hint='';
 if(count>0||r.time>1&&r.v<1)hint=matchMedia('(pointer:coarse)').matches?'Удерживайте газ':'Газ  W / ↑    ·    Руль  A / D';
 else if(shiftUp)hint='Повысьте передачу  +';
 else if(manual&&r.gear>1&&r.rpm<.52)hint='Понизьте передачу  −';
 else if(Math.abs(r.x)>7.55)hint='Вернитесь на трассу';
 else if(r.lastLap&&r.time-r.lapStart<2.8)hint='Последний круг   ·   '+fmt(r.lastLap);
 else if(r.v>r.tr.limit(r.s+27)*1.5)hint=r.tr.curve(r.s+27)>0?'Тормозите   →':'←   Тормозите';
 if($('hint').textContent!==hint)$('hint').textContent=hint;
 for(let b of all('[data-key]'))b.classList.toggle('pressed',!!held[b.dataset.key]);
 drawMap();drawDial()
}
let lag=0;
function frame(now){
 requestAnimationFrame(frame);
 if(state!=='race')return;
 const delta=clock?(now-clock)/1000:0;clock=now;
 if(delta>.036&&count<1&&view.quality>.62&&race.v>0){
   if(++lag>13){view.quality*=.8;view.size(true);lag=0}
 }else lag=Math.max(0,lag-1);
 const dt=Math.min(.5,delta),gas=!!held.gas,brake=!!held.brake;
 if(count>0){
   count-=Math.min(1,delta);
   if(lastCount!==Math.ceil(count)){lastCount=Math.ceil(count);beep(count>0?475:990)}
 }else{
   pending+=dt;
   while(pending>=1/120){race.tick(1/120,gas,brake,(held.right||0)-(held.left||0));pending-=1/120}
 }
 engine(count>0&&gas?.57:race.rpm,gas);
 if(count>0){
   const label=String(Math.ceil(count));
   if($('signal').textContent!==label)$('signal').textContent=label;
   return
 }
 updateHud();view.drive(race,brake,profile.high);
 if(race.finished)finish()
}
window.addEventListener('resize',()=>{if(!view)return;if(state==='menu')view.menu(angle);else{view.size(true);view.drive(race,false,profile.high)}});
function boot(){
 const el=$('view');
 try{view=new View(el);setMode(profile.manual);audioIcons();showMenu()}
 catch(error){
  console.warn('Using canvas renderer',error);
  const c=document.createElement('canvas');el.replaceWith(c);c.id='view';
  view=new LiteView(c);setMode(profile.manual);audioIcons();showMenu()
 }
 $('loading').hidden=true;requestAnimationFrame(frame)
}
document.fonts.ready.then(boot)
