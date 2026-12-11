"use strict";
function renderResults() {
 $("results-list").replaceChildren();$("results-count").textContent="Партий: "+archive.entries.length;
 $("results-empty").hidden=archive.entries.length>0;$("results-scroll").hidden=!archive.entries.length;
 $("results-storage-note").textContent=archive.persistent?"Последние 50 партий сохраняются в этом браузере.":"Хранилище браузера недоступно: результаты останутся до закрытия страницы.";
 const dateFormat=new Intl.DateTimeFormat("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"Europe/Moscow"});
 const timeFormat=new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"});
 archive.entries.forEach(entry=>{
  const row=document.createElement("tr"),dateCell=document.createElement("td"),date=document.createElement("time"),time=document.createElement("span");
  date.className="results-date";date.dateTime=entry.finishedAt;date.textContent=dateFormat.format(new Date(entry.finishedAt));
  time.className="results-time";time.textContent=timeFormat.format(new Date(entry.finishedAt));dateCell.append(date,time);
  const score=document.createElement("td");score.textContent="$"+format(entry.score);if(entry.entryFee){const net=document.createElement("small");net.className="results-time";const delta=entry.score-entry.entryFee;net.textContent=`Итог: ${delta>=0?"+":"−"}$${format(Math.abs(delta))}`;score.append(net);}
  if(entry.record){const badge=document.createElement("span");badge.className="result-record-badge";badge.textContent="РЕКОРД";badge.title="Личный рекорд на момент завершения партии";score.append(badge);}
  const turns=document.createElement("td");turns.textContent=entry.stopped?`${entry.combos+entry.fails} / ${entry.total} · стоп`:entry.total;
  const counts=document.createElement("td");counts.textContent=`${entry.combos} / ${entry.fails}`;counts.setAttribute("aria-label",`Ходов с комбо: ${entry.combos}, фейлов: ${entry.fails}`);
  row.append(dateCell,score,turns,counts);$("results-list").append(row);
 });
}
function saveCompletedGame() {
 if(resultSaved || !["finished","stopped"].includes(game.phase))return;
 const id=typeof crypto!=="undefined" && typeof crypto.randomUUID==="function"?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
 archive.add(completedResult(game,id,new Date().toISOString(),newRecord));resultSaved=true;renderResults();
 $("results-scroll").scrollTop=0;
}
let fireworksSession=null;
function stopFireworks() {
 if(fireworksSession){cancelAnimationFrame(fireworksSession.frame);fireworksSession.ctx.clearRect(0,0,fireworksSession.width,fireworksSession.height);fireworksSession=null;}
 $("fireworks").hidden=true;
}
function resizeFireworks() {
 const state=fireworksSession;if(!state)return;
 state.width=innerWidth;state.height=innerHeight;const ratio=Math.min(devicePixelRatio||1,2);
 state.canvas.width=Math.round(state.width*ratio);state.canvas.height=Math.round(state.height*ratio);state.ctx.setTransform(ratio,0,0,ratio,0,0);
}
function startFireworks() {
 stopFireworks();if(reducedMotion.matches || document.hidden)return;
 const canvas=$("fireworks"),ctx=canvas.getContext("2d");if(!ctx)return;
 const now=performance.now();
 const state={canvas,ctx,width:0,height:0,frame:0,started:now,last:now,launched:0,rockets:[],particles:[]};
 fireworksSession=state;canvas.hidden=false;resizeFireworks();
 const colors=["#f4db70","#d9f38a","#ff9569","#84dce5","#d4b8ff"];
 const launches=[0,.24,.55,.92,1.3,1.65,2.1,2.55,3];
 const burst=rocket=>{
  const count=state.width<600?38:62;
  for(let i=0;i<count;i++){
   const angle=Math.PI*2*i/count+(Math.random()-.5)*.1,speed=45+Math.random()*105,life=.95+Math.random()*.85;
   state.particles.push({x:rocket.x,y:rocket.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,maxLife:life,color:i%7===0?"#fff4c9":rocket.color,radius:1+Math.random()*1.5});
  }
  if(state.particles.length>550)state.particles.splice(0,state.particles.length-550);
 };
 const tick=timestamp=>{
  if(fireworksSession!==state)return;
  if(!$("result-dialog").open || document.hidden || reducedMotion.matches){stopFireworks();return;}
  const elapsed=(timestamp-state.started)/1000,dt=Math.min(.035,Math.max(.001,(timestamp-state.last)/1000));state.last=timestamp;
  ctx.clearRect(0,0,state.width,state.height);ctx.globalCompositeOperation="lighter";
  while(state.launched<launches.length && elapsed>=launches[state.launched]){
   const index=state.launched++,side=index%2===0?.12+Math.random()*.21:.67+Math.random()*.21;
   const sx=state.width*(.2+Math.random()*.6),sy=state.height+10,tx=state.width*side,ty=state.height*(.07+Math.random()*.28);
   state.rockets.push({sx,sy,tx,ty,x:sx,y:sy,age:0,duration:.65+Math.random()*.23,color:colors[index%colors.length]});
  }
  state.rockets=state.rockets.filter(rocket=>{
   rocket.age+=dt;const progress=Math.min(1,rocket.age/rocket.duration),ease=1-Math.pow(1-progress,1.8),px=rocket.x,py=rocket.y;
   rocket.x=rocket.sx+(rocket.tx-rocket.sx)*progress;rocket.y=rocket.sy+(rocket.ty-rocket.sy)*ease;
   ctx.globalAlpha=.9;ctx.strokeStyle=rocket.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py+8);ctx.lineTo(rocket.x,rocket.y);ctx.stroke();
   if(progress===1){burst(rocket);return false;}return true;
  });
  state.particles=state.particles.filter(particle=>{
   particle.life-=dt;if(particle.life<=0)return false;
   const px=particle.x,py=particle.y;particle.vx*=Math.exp(-.65*dt);particle.vy+=78*dt;particle.x+=particle.vx*dt;particle.y+=particle.vy*dt;
   ctx.globalAlpha=Math.pow(particle.life/particle.maxLife,.7);ctx.strokeStyle=particle.color;ctx.fillStyle=particle.color;ctx.lineWidth=particle.radius;
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(particle.x,particle.y);ctx.stroke();ctx.beginPath();ctx.arc(particle.x,particle.y,particle.radius*.65,0,Math.PI*2);ctx.fill();return true;
  });
  ctx.globalAlpha=1;
  if(elapsed>6 || (state.launched===launches.length && !state.rockets.length && !state.particles.length)){stopFireworks();return;}
  state.frame=requestAnimationFrame(tick);
 };
 state.frame=requestAnimationFrame(tick);
}
window.addEventListener("resize",resizeFireworks);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopFireworks();});
function updateBestDisplay() {$("best").textContent=format(bestScore);$("best").parentElement.classList.toggle("is-long",bestScore>=10000);}
function readBest() {try {const n = Number(localStorage.getItem("kubomania.best.v2."+game.total)); bestScore = Number.isSafeInteger(n) && n>=0 ? n : 0;} catch {bestScore=0;} updateBestDisplay();}
function saveBest() {newRecord = game.score > bestScore; if(newRecord) {bestScore=game.score; try {localStorage.setItem("kubomania.best.v2."+game.total,String(bestScore));} catch {} updateBestDisplay();}}
function setStatus(title,text,tone="neutral",symbol="✦") {$("status-title").textContent=title; $("status-text").textContent=text; $("status").dataset.tone=tone; $("status-symbol").textContent=symbol;}
