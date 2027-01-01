'use strict';
// WebRTC transports game data between the two browsers. Same-origin tabs
// can use BroadcastChannel without depending on an external signalling server.
let room=null;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const cleanName=s=>String(s||'').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,16);
// Personal photo data never goes to the peer or signalling service.
function publicStyle(p={}){
 const out={finish:finishes.includes(p.finish)?p.finish:'solid',tyres:clamp(p.tyres|0,0,3),
   splitter:!!p.splitter,skirts:!!p.skirts,diffuser:!!p.diffuser,tailbar:!!p.tailbar,whitewall:!!p.whitewall,wing:!!p.wing,halos:!!p.halos,tips:!!p.tips,hue:clamp(p.hue|0,0,4),led:!!p.led,rims:!!p.rims,letter:typeof p.letter==='string'?p.letter.slice(0,14):''};
 for(const k of ['paint','trim'])if(typeof p[k]==='string'&&/^#[a-f0-9]{6}$/i.test(p[k]))out[k]=p[k];
 return out
}
const invitation=()=>/^#(?:duel|drive)=([0-9a-f]{32})$/.exec(location.hash)?.[1];
function clearLink(){if(invitation())history.replaceState(null,'',location.pathname+location.search)}
function setStatus(msg){if($('connection'))$('connection').textContent=msg}
function send(m){room?.channel?.send(m)}
function ping(){
 if(!room?.channel)return;
 send({k:'ping',t:Date.now()})
}
function shutdown(notify=true){
 const q=room;if(!q)return;
 if(notify)send({k:'leave'});
 room=null;clearInterval(q.timer);clearTimeout(q.deadline);clearTimeout(q.dial);
 q.bus?.close();q.connection?.close();q.peer?.destroy()
}
function disconnected(q,msg='Соперник вышел'){
 if(room!==q)return;
 shutdown(false);
 if(race?.online&&['race','waiting','finish'].includes(state)){
   const other=race.bots[0];
   if(!other.finish)other.dnf=true;
   if(state==='waiting'){showMenu();return}
   if(state==='finish'){updateResults();return}
   if($('peerName'))$('peerName').textContent=msg;
 }else if(dialog==='duel'){
   setStatus(msg);$('joinBtn').hidden=true;$('retry').hidden=false
 }
}
function connectDuel(code,host,pilot){
 const q=room={host,code,pilot,session:token(),ready:false,seen:Date.now(),offset:0,rtt:Infinity,seq:0,lastSeq:-1,localAt:Date.now()+11000};
 const active=()=>room===q;
 const fail=msg=>{
   if(!active()||q.channel)return;
   if(!host&&q.bus){q.localAt=0;q.bus.postMessage({from:q.session,open:true})}
   setStatus(msg);if($('retry'))$('retry').hidden=false
 };
 const unlock=msg=>{
   if(!active()||q.channel)return;
   setStatus(msg);
   if(host&&$('inviteBox'))$('inviteBox').hidden=false
 };
 function attach(channel){
   if(!active()||q.channel)return false;
   q.channel=channel;q.seen=Date.now();clearTimeout(q.deadline);clearTimeout(q.dial);
   if(channel.local){q.peer?.destroy();q.peer=null}
   setStatus('Соединение установлено');if($('retry'))$('retry').hidden=true;
   send({k:'hello',pilot:q.pilot,starter:publicStyle(partsFor(8))});ping();return true
 }
 function receive(m){
   if(!active()||!m||typeof m!=='object')return;
   q.seen=Date.now();
   if(m.k==='ping'){send({k:'pong',t:m.t,server:Date.now()});return}
   if(m.k==='pong'&&Number.isFinite(m.server)){
     const diff=Date.now()-m.t;
     if(diff>=0&&diff<q.rtt&&!q.racing){q.rtt=diff;q.offset=m.server+diff/2-Date.now()}
     return
   }
   if(m.k==='leave'||m.k==='busy'){disconnected(q,m.k==='busy'?'В лобби уже два пилота':'Соперник вышел');return}
   if(m.k==='hello'&&!q.remote){
     const x=m.pilot;
     if(!x||!(selectable.includes(x.id)||q.pilot.free&&streetIds.includes(x.id)))return;
     if(!!x.free!==!!q.pilot.free){disconnected(q,'Разные режимы игры. Обновите страницу и откройте ссылку заново.');return}
     if(!host&&x.free)q.pilot.stop=Number.isInteger(x.stop)&&x.stop>=0&&x.stop<portStops.length?x.stop:0;
     q.remote={name:cleanName(x.name)||'Пилот',id:x.id,style:publicStyle(x.style||{})};
     if(!host){
       if(!Number.isInteger(x.track)||!circuits[x.track]||![2,3,4,5].includes(x.laps))return;
       q.pilot.track=x.track;q.pilot.laps=x.laps
     }
     if(!q.pilot.free&&!q.pilot.track){
       if(!host&&q.pilot.id!==8){q.pilot.id=8;q.pilot.style=publicStyle(partsFor(8))}
       if(host&&q.remote.id!==8){q.remote.id=8;q.remote.style=publicStyle(m.starter||{})}
     }
     send({k:'hello',pilot:q.pilot});
     showPair();ping();return
   }
   if(!q.remote)return;
   if(m.k==='ready'&&host&&!q.racing){q.ready=true;showPair();return}
   if(m.k==='prepare'&&!host&&q.ready&&!q.racing){
     warmup(q);send({k:'loaded'});return
   }
   if(m.k==='loaded'&&host&&q.racing&&state==='waiting'){
     const at=Date.now()+3800;
     send({k:'go',at,offset:q.offset});beginDuel(q,at);return
   }
   if(m.k==='go'&&!host&&state==='waiting'&&Number.isFinite(m.at)){
     const skew=q.rtt<Infinity?q.offset:-(m.offset||0);
     const at=m.at-skew;beginDuel(q,Math.abs(at-Date.now())<6000?at:Date.now()+3500);return
   }
   if(q.pilot.free){receiveTrip(q,m);return}
   if(!q.racing||!race?.online||m.k!=='pose'||!Array.isArray(m.p)||!m.p.every(Number.isFinite)||m.p.length!==9)return;
   const [seq,s,x,v,a,finish,brake,lights,fogs]=m.p;
   if(seq<=q.lastSeq)return;
   q.lastSeq=seq;
   const o=race.bots[0];
   if(o.finish)return;
   o.remoteTime=Number.isFinite(m.time)?m.time:race.time;
   o.forward=Number.isFinite(m.forward)?clamp(m.forward,-155,155):v*Math.cos(a);
   o.sideways=Number.isFinite(m.sideways)?clamp(m.sideways,-110,110):0;
   Object.assign(o,{toS:clamp(s,0,race.end),toX:clamp(x,-10.6,10.6),v:clamp(v,0,131),toAngle:clamp(a,-Math.PI,Math.PI),brake:!!brake,boosting:m.boost===true,lights:!!lights,fogs:!!fogs,stamp:Date.now()});
   if(finish>0&&s>=race.end-.1){
     o.finish=finish;o.s=race.end;o.v=0;
     if(state==='finish')updateResults()
   }
 }
 q.timer=setInterval(()=>{
   if(!active())return;
   if(!q.channel){if(!host&&Date.now()>=q.localAt)q.bus?.postMessage({from:q.session,open:true});return}
   if(Date.now()-q.seen>(state==='waiting'&&q.pilot.free?60000:20000)){disconnected(q,'Соединение потеряно');return}
   ping();if(!q.remote)send({k:'hello',pilot:q.pilot})
 },1600);
 if(typeof BroadcastChannel!=='undefined'){
   q.bus=new BroadcastChannel('voltduel-'+code);
   q.bus.onmessage=({data:d})=>{
     if(!active()||!d||d.from===q.session||d.to&&d.to!==q.session)return;
     const local={local:true,send:m=>q.bus.postMessage({from:q.session,to:d.from,m})};
     if(host&&d.open){
       if(q.channel&&!q.channel.local&&q.connection?.peer==='volt-pilot-'+d.from)return;
       if(q.channel&&q.localId!==d.from){local.send({k:'busy'});return}
       q.localId=d.from;q.bus.postMessage({from:q.session,to:d.from,accept:true});attach(local)
     }else if(!host&&d.accept&&!q.channel){q.localId=d.from;attach(local)}
     else if(q.channel?.local&&q.localId===d.from&&d.m)receive(d.m);
     else if(d.m?.k==='busy'&&!q.channel)receive(d.m)
   };
   // Allow a local tab to join if signalling or WebRTC is unavailable.
 }
 function bind(con){
   con.on('open',()=>{
     if(!active())return con.close();
     if(!attach({send:m=>{if(con.open)try{con.send(m)}catch{}}})){
       con.send({k:'busy'});setTimeout(()=>con.close(),450);return
     }
     q.connection=con
   });
   con.on('data',m=>{if(q.connection===con)receive(m)});
   con.on('close',()=>{if(q.connection===con)disconnected(q)});
   con.on('error',()=>{if(q.connection===con)disconnected(q,'Связь прервалась');else fail('Не удалось соединиться. Проверьте сеть и повторите.')})
 }
 function dial(){
   if(!active()||q.channel)return;
   const target='volt-gp-'+code;
   q.deadline=setTimeout(()=>fail('Нет связи. Проверьте интернет или создайте новое лобби.'),22000);
   try{
     // Keep PeerJS's public STUN/TURN pool and try TCP as well on networks without UDP.
     const config=window.peerjs?.util?.defaultConfig;
     const opts={secure:true,debug:1};
     if(config?.iceServers)opts.config={...config,iceServers:config.iceServers.map(server=>{
       const urls=[server.urls].flat();
       return {...server,urls:[...urls,...urls.filter(u=>/^turn:[^?]+$/.test(u)).map(u=>u+'?transport=tcp')]}
     })};
     const peer=q.peer=new Peer(host?target:'volt-pilot-'+q.session,opts);
     peer.on('open',()=>{
       if(!active()||q.channel)return;
       clearTimeout(q.deadline);
       if(host){$('retry').hidden=true;unlock('Лобби открыто. Отправьте ссылку другу.')}
       else{
         setStatus('Соединяемся с организатором…');
         q.deadline=setTimeout(()=>fail('Нет ответа. Проверьте, что лобби открыто. Если сеть блокирует WebRTC, смените сеть.'),22000);
         bind(peer.connect(target,{serialization:'json',reliable:true}))
       }
     });
     peer.on('connection',con=>{if(host)bind(con);else con.close()});
     peer.on('disconnected',()=>{if(!q.channel)fail('Нет связи с сервером лобби. Попробуйте снова.')});
     peer.on('error',e=>{
       if(e.type==='peer-unavailable')fail('Лобби не найдено. Попросите друга открыть новую комнату.');
       else if(e.type!=='webrtc'||!host)fail('Сервер лобби недоступен. Проверьте сеть и повторите.')
     })
   }catch{fail('Соединение WebRTC недоступно в этом браузере.')}
 }
 if(host)$('inviteBox').hidden=false;dial()
}
function duelScreen(code=invitation(),free=!!code&&location.hash.startsWith('#drive='),stop=0,car=profile.car){
 if(state!=='menu')return;
 const host=!code,link=code||token();
 let id=free?car:host&&!profile.track?8:profile.car,manual=profile.manual;
 const html='<p>'+(free?(host?'Порто-Венто · '+portStops[stop][0]+' · свободная езда вдвоём':'Друг приглашает вас в Порто-Венто. Выберите болид для свободной езды.'):host?circuits[profile.track].name+' · '+lapLabel(profile.laps)+' · 1 на 1':'Друг приглашает вас на гонку. На первом этапе у всех Rosso 19. Для других этапов выберите болид.')+'</p>'+
 '<div class="form"><label>Ваш ник<input id="nickname" autocomplete="off" maxlength="16" placeholder="Пилот" /></label><label>Машина<select id="duelCar">'+(!free&&host&&!profile.track?[8]:free?garageCars():availableCars()).map(i=>'<option value="'+i+'">'+cars[i][0]+'</option>').join('')+'</select></label><label>Коробка передач<select id="duelShift"><option>Автомат</option><option>Ручная</option></select></label></div>'+
 '<div id="inviteBox" hidden><div class="invite"><input id="url" readonly aria-label="Ссылка на лобби"/><button id="copy">Копировать</button></div></div><div id="pair"></div><p id="connection">Соединение через WebRTC. Не закрывайте вкладку. Делитесь ссылкой только с другом.</p><button class="secondary" id="retry" hidden>Повторить подключение</button>';
 openDialog('duel',host?'Лобби':'Приглашение',html,[[host?'Создать лобби':'Войти в лобби',enter],['Назад',()=>{shutdown();clearLink();closeDialog()}]]);
 const btn=$('dialog').querySelector('.primary');btn.id='joinBtn';
 $('nickname').value=profile.nick||'';$('duelCar').value=id;$('duelShift').selectedIndex=Number(manual);
 const mode=free?'drive':'duel';
 $('url').value=typeof platformInvite==='function'?platformInvite(mode,link):location.origin+location.pathname+'#'+mode+'='+link;
 $('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText($('url').value);$('copy').textContent='Готово ✓'}
   catch{$('url').focus();$('url').select();setStatus('Скопируйте выделенную ссылку и отправьте другу.')}
 };
 $('retry').onclick=()=>{shutdown();duelScreen(code,free,stop,id)};
 function enter(){
   if(room)return;
   audioInit();setPilotName($('nickname').value);
   const name=profile.nick||(host?'Пилот 1':'Пилот 2');
   id=+$('duelCar').value;manual=!!$('duelShift').selectedIndex;
   if(!free&&host&&blocked(profile.track,id)){setStatus(blocked(profile.track,id));return}
   $('dialog').querySelector('.form').hidden=true;btn.hidden=true;
   setStatus('Подключение…');
   connectDuel(link,host,{name,id,free,stop,style:publicStyle(partsFor(id)),manual,track:profile.track,laps:profile.laps})
 }
}
function showPair(){
 const q=room,b=$('joinBtn');if(!q||!b)return;
 $('inviteBox').hidden=true;$('retry').hidden=true;
 $('pair').replaceChildren();
 for(const [p,me] of [[q.pilot,true],[q.remote,false]]){
   const el=document.createElement('div');el.className='rank';el.textContent=p.name+(me?' · вы':'');
   let v=document.createElement('b');v.textContent=cars[p.id][0];el.append(v);$('pair').append(el)
 }
 setStatus((q.pilot.free?'Свободная езда · '+portStops[q.pilot.stop][0]:circuits[q.pilot.track].name+' · '+lapLabel(q.pilot.laps))+' · '+(q.channel.local?'Локально':'WebRTC')+' · '+(q.host?(q.ready?'Соперник готов':'Ждём готовности друга'):(q.ready?'Ждём старта':'Соединение установлено')));
 const first=!q.pilot.track;
 const lock=q.pilot.free?false:blocked(q.pilot.track,q.pilot.id)||(first&&q.remote.id!==8?'На первом этапе оба пилота должны выбрать Rosso 19':'');
 if(lock){setStatus(circuits[q.pilot.track].name+' · '+lock);b.hidden=true;return}
 b.hidden=false;b.disabled=q.host?!q.ready:q.ready;
 b.textContent=q.host?'Общий старт':q.ready?'Готов ✓':'Готов к старту';
 b.onclick=()=>{
   if(q.host){send({k:'prepare'});warmup(q)}
   else{q.ready=true;send({k:'ready'});showPair();ping()}
 }
}
function warmup(q){
 if(!q.pilot.free&&(blocked(q.pilot.track,q.pilot.id)||(!q.pilot.track&&q.remote.id!==8)))return;
 q.racing=true;clearLink();
 launch(q.pilot.free?new Cruise(q.pilot.id,q.pilot.manual,q.remote,q.host,q.pilot.stop):new Race(q.pilot.track,q.pilot.id,q.pilot.manual,q.pilot.laps,q.remote,q.host),true);
 $('signal').textContent='';$('hint').textContent='Готовим общий старт…';
}
function beginDuel(q,at){q.start=at;count=3;state='race';clock=0;updateHud()}
function broadcastPose(force=false){
 if(!room?.racing||(!force&&Date.now()-(room.sent||0)<55))return;
 room.sent=Date.now();
 if(race.free){
   const r=race;
   send({k:'trip',city:trafficPacket(r),p:[++room.seq,r.px,r.pz,r.head,r.v,r.ax,r.az,r.slip,r.steer,+r.boosting,+(!!held.brake||r.hand),+r.lights,+r.fogs]});return
 }
 const scale=1-clamp(race.tr.curve(race.s)*race.x,-.32,.32);
 send({k:'pose',time:race.time,forward:race.v*Math.cos(race.angle+race.slip)/scale,sideways:race.dx,boost:!!race.boosting,p:[++room.seq,race.s,race.x,race.v,race.angle,race.finish||0,+(!!held.brake||race.hand),+race.lights,+race.fogs]})
}
function smoothRemote(dt){
 if(race.free){followTrip(race,dt);return}
 const o=race.bots[0];
 if(o.finish||o.dnf||!o.stamp)return;
 if(o.push&&o.remoteTime<o.push.at&&race.time-o.push.at<.33){
   o.v=o.push.v;o.dx=o.push.dx;
   o.s=clamp(o.s+dt*o.push.ds,0,race.end-.01);
   o.x=clamp(o.x+dt*o.dx,-10.55,10.55);
   o.push.dx*=Math.exp(-dt*6.8);return
 }
 o.push=null;
 // Extrapolate from the shared race clock. Feed the collision solver small
 // increments, even after a delayed packet or a low-FPS frame.
 const age=clamp(race.time+dt-o.remoteTime,0,.32);
 const goal=clamp(o.toS+age*o.forward,0,race.end-.01);
 const side=clamp(o.toX+age*o.sideways,-10.55,10.55);
 const t=1-Math.exp(-dt*20);
 const step=(val,target,rate,limit)=>val+clamp((target-val)*t+rate*dt*(1-t),-limit*dt,limit*dt);
 o.s=clamp(step(o.s,goal,age>=.32?0:o.forward,165),0,race.end-.01);
 const lastX=o.x;
 o.x=clamp(step(o.x,side,age>=.32?0:o.sideways,110),-10.55,10.55);
 o.angle=signed(o.angle+signed((o.toAngle??o.angle)-o.angle)*t);
 if(dt>0)o.dx=mix(o.dx,clamp((o.x-lastX)/dt,-110,110),t)
}
